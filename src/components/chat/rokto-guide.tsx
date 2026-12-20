"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowUpRight,
  ClipboardList,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError, getErrorMessage } from "@/lib/api";
import {
  CHAT_MAX_MESSAGE_LENGTH,
  CHAT_SOURCES,
  DEFAULT_SUGGESTED_QUESTIONS,
  STATIC_FAQ,
  sendChatMessage,
  type ChatLocale,
  type ChatMessage,
  type ChatSource,
  type ChatSuggestedQuestions,
} from "@/lib/chat";
import { cn } from "@/lib/utils";

interface UiCopy {
  launcher: string;
  title: string;
  subtitle: string;
  aiBadge: string;
  fallbackBadge: string;
  closeShort: string;
  clear: string;
  close: string;
  open: string;
  languageLabel: string;
  intro: string;
  introNote: string;
  privacyNotice: string;
  disclaimer: string;
  suggestionsTitle: string;
  inputLabel: string;
  inputPlaceholder: string;
  send: string;
  thinking: string;
  you: string;
  assistant: string;
  fallbackTitle: string;
  fallbackBody: string;
  retryAi: string;
  faqTitle: string;
  sourcesTitle: string;
  charCount: (length: number, max: number) => string;
}

const COPY: Record<ChatLocale, UiCopy> = {
  en: {
    launcher: "Ask Rokto Guide",
    title: "Rokto Guide",
    subtitle: "Blood donation education assistant",
    aiBadge: "AI assistant",
    fallbackBadge: "Static FAQ mode",
    closeShort: "Close",
    clear: "Clear chat",
    close: "Close Rokto Guide",
    open: "Open Rokto Guide",
    languageLabel: "Language",
    intro:
      "Hi! I'm Rokto Guide. Ask me general questions about blood donation eligibility, preparation, the donation process and aftercare.",
    introNote:
      "I share general education only — I don't diagnose, prescribe, or decide whether you personally can donate.",
    privacyNotice:
      "Please don't share personal medical information, contact details or other private data.",
    disclaimer:
      "Educational information only — not medical advice, diagnosis, or a personal eligibility decision. Local criteria vary; final screening must be done by qualified medical personnel. For urgent symptoms, seek urgent medical care.",
    suggestionsTitle: "Suggested questions",
    inputLabel: "Message Rokto Guide",
    inputPlaceholder: "Ask about blood donation…",
    send: "Send message",
    thinking: "Rokto Guide is thinking…",
    you: "You",
    assistant: "Rokto Guide",
    fallbackTitle: "Static FAQ mode",
    fallbackBody:
      "AI answers aren't available right now. Here are answers from our curated WHO-based FAQ instead.",
    retryAi: "Try AI again",
    faqTitle: "Frequently asked questions",
    sourcesTitle: "Sources",
    charCount: (length, max) => `${length}/${max}`,
  },
  bn: {
    launcher: "Rokto Guide-কে জিজ্ঞাসা করুন",
    title: "Rokto Guide",
    subtitle: "রক্তদান বিষয়ক শিক্ষামূলক সহায়ক",
    aiBadge: "AI সহায়ক",
    fallbackBadge: "স্ট্যাটিক FAQ মোড",
    closeShort: "বন্ধ করুন",
    clear: "চ্যাট মুছুন",
    close: "Rokto Guide বন্ধ করুন",
    open: "Rokto Guide খুলুন",
    languageLabel: "ভাষা",
    intro:
      "নমস্কার! আমি Rokto Guide। রক্তদানের যোগ্যতা, প্রস্তুতি, রক্তদান প্রক্রিয়া ও পরে করণীয় সম্পর্কে সাধারণ প্রশ্ন করুন।",
    introNote:
      "আমি শুধু সাধারণ শিক্ষামূলক তথ্য দিই — রোগনির্ণয়, ওষুধের পরামর্শ বা আপনি ব্যক্তিগতভাবে রক্ত দিতে পারবেন কি না তার সিদ্ধান্ত দিই না।",
    privacyNotice:
      "অনুগ্রহ করে ব্যক্তিগত চিকিৎসা তথ্য, যোগাযোগের ঠিকানা বা অন্য কোনো গোপন তথ্য শেয়ার করবেন না।",
    disclaimer:
      "শুধুই শিক্ষামূলক তথ্য — এটি চিকিৎসা পরামর্শ, রোগনির্ণয় বা ব্যক্তিগত যোগ্যতার সিদ্ধান্ত নয়। স্থানীয় নিয়ম ভিন্ন হতে পারে; চূড়ান্ত স্ক্রিনিং অবশ্যই যোগ্য চিকিৎসা কর্মীর মাধ্যমে করাতে হবে। জরুরি উপসর্গ হলে দ্রুত জরুরি চিকিৎসা নিন।",
    suggestionsTitle: "প্রস্তাবিত প্রশ্ন",
    inputLabel: "Rokto Guide-কে বার্তা লিখুন",
    inputPlaceholder: "রক্তদান সম্পর্কে জিজ্ঞাসা করুন…",
    send: "বার্তা পাঠান",
    thinking: "Rokto Guide ভাবছে…",
    you: "আপনি",
    assistant: "Rokto Guide",
    fallbackTitle: "স্ট্যাটিক FAQ মোড",
    fallbackBody:
      "এই মুহূর্তে AI উত্তর পাওয়া যাচ্ছে না। এর বদলে WHO-ভিত্তিক আমাদের নির্বাচিত FAQ-এর উত্তর দেখুন।",
    retryAi: "আবার AI চেষ্টা করুন",
    faqTitle: "সচরাচর জিজ্ঞাসিত প্রশ্ন",
    sourcesTitle: "সূত্র",
    charCount: (length, max) => `${length}/${max}`,
  },
};

interface FallbackState {
  reason: string;
  failedContent: string | null;
}

function safeHttpUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
  } catch {
    return null;
  }
  return null;
}

const LINK_CLASSES =
  "font-medium text-primary underline underline-offset-2 hover:text-crimson-deep break-words";

/**
 * Minimal markdown renderer that never uses innerHTML. Supports bold, inline
 * links (http/https only, sanitized) and bare URLs; everything else is
 * rendered as plain text nodes so model output cannot inject markup.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>()]+)/g;
  let lastIndex = 0;
  let index = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const key = `${keyPrefix}-${index}`;
    index += 1;

    if (match[1] !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {match[1]}
        </strong>,
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const url = safeHttpUrl(match[3]);
      if (url) {
        nodes.push(
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASSES}
          >
            {match[2]}
          </a>,
        );
      } else {
        nodes.push(match[0]);
      }
    } else if (match[4] !== undefined) {
      const trailing = /[.,;:!?]+$/.exec(match[4])?.[0] ?? "";
      const urlText = match[4].slice(0, match[4].length - trailing.length);
      const url = safeHttpUrl(urlText);
      if (url) {
        nodes.push(
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASSES}
          >
            {urlText}
          </a>,
        );
        if (trailing) nodes.push(trailing);
      } else {
        nodes.push(match[0]);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  let blockKey = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (line.trim() === "") {
      index += 1;
      continue;
    }

    const bulletMatch = /^\s*[-*•]\s+(.*)$/.exec(line);
    const orderedMatch = /^\s*\d+[.)]\s+(.*)$/.exec(line);

    if (bulletMatch || orderedMatch) {
      const ordered = Boolean(orderedMatch && !bulletMatch);
      const items: ReactNode[] = [];
      while (index < lines.length) {
        const current = lines[index] ?? "";
        const itemMatch = ordered
          ? /^\s*(\d+)[.)]\s+(.*)$/.exec(current)
          : /^\s*[-*•]\s+(.*)$/.exec(current);
        if (!itemMatch) break;
        const itemText = ordered ? (itemMatch[2] ?? "") : (itemMatch[1] ?? "");
        items.push(
          <li key={`li-${index}`} className="leading-relaxed">
            {renderInline(itemText, `b${blockKey}-i${index}`)}
          </li>,
        );
        index += 1;
      }
      blocks.push(
        ordered ? (
          <ol
            key={`block-${blockKey}`}
            className="list-decimal space-y-1 pl-5"
          >
            {items}
          </ol>
        ) : (
          <ul key={`block-${blockKey}`} className="list-disc space-y-1 pl-5">
            {items}
          </ul>
        ),
      );
      blockKey += 1;
      continue;
    }

    const headingMatch = /^\s*#{1,6}\s+(.*)$/.exec(line);
    if (headingMatch) {
      blocks.push(
        <p
          key={`block-${blockKey}`}
          className="font-semibold break-words text-foreground"
        >
          {renderInline(headingMatch[1] ?? "", `h${blockKey}`)}
        </p>,
      );
      blockKey += 1;
      index += 1;
      continue;
    }

    const paragraphLines: string[] = [line];
    index += 1;
    while (index < lines.length) {
      const next = lines[index] ?? "";
      if (
        next.trim() === "" ||
        /^\s*[-*•]\s+/.test(next) ||
        /^\s*\d+[.)]\s+/.test(next) ||
        /^\s*#{1,6}\s+/.test(next)
      ) {
        break;
      }
      paragraphLines.push(next);
      index += 1;
    }
    blocks.push(
      <p
        key={`block-${blockKey}`}
        className="leading-relaxed break-words whitespace-pre-line"
      >
        {renderInline(paragraphLines.join("\n"), `p${blockKey}`)}
      </p>,
    );
    blockKey += 1;
  }

  return <div className="space-y-2">{blocks}</div>;
}

function isNonEmptySuggestions(
  value: ChatSuggestedQuestions | undefined,
): value is ChatSuggestedQuestions {
  return Boolean(
    value &&
      Array.isArray(value.en) &&
      value.en.length > 0 &&
      Array.isArray(value.bn) &&
      value.bn.length > 0,
  );
}

export function RoktoGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [locale, setLocale] = useState<ChatLocale>("en");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [fallback, setFallback] = useState<FallbackState | null>(null);
  const [suggestions, setSuggestions] = useState<ChatSuggestedQuestions>(
    DEFAULT_SUGGESTED_QUESTIONS,
  );
  const [sources, setSources] = useState<ChatSource[]>(CHAT_SOURCES);

  const requestSeq = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const copy = COPY[locale];
  const isFallback = fallback !== null;

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [isOpen, messages, isLoading, fallback]);

  async function requestReply(
    conversation: ChatMessage[],
    failedContent: string | null,
  ) {
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    setIsLoading(true);
    setFallback(null);

    try {
      const response = await sendChatMessage(conversation);
      if (requestSeq.current !== seq) return;
      if (typeof response.reply !== "string" || !response.reply.trim()) {
        throw new ApiError("Rokto Guide returned an empty answer.", {
          status: 502,
          code: "EMPTY_REPLY",
        });
      }
      setMessages([
        ...conversation,
        { role: "assistant", content: response.reply },
      ]);
      if (isNonEmptySuggestions(response.suggestedQuestions)) {
        setSuggestions(response.suggestedQuestions);
      }
      if (Array.isArray(response.sources) && response.sources.length > 0) {
        const safeSources = response.sources.filter(
          (source): source is ChatSource =>
            Boolean(
              source &&
                typeof source.title === "string" &&
                typeof source.url === "string" &&
                safeHttpUrl(source.url),
            ),
        );
        if (safeSources.length > 0) setSources(safeSources);
      }
    } catch (error) {
      if (requestSeq.current !== seq) return;
      setFallback({
        reason: getErrorMessage(error),
        failedContent,
      });
    } finally {
      if (requestSeq.current === seq) setIsLoading(false);
    }
  }

  function handleSend(text?: string) {
    if (isLoading) return;
    const content = (text ?? input).trim().slice(0, CHAT_MAX_MESSAGE_LENGTH);
    if (!content) return;
    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content },
    ];
    setMessages(nextMessages);
    setInput("");
    void requestReply(nextMessages, content);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleSend();
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSend();
    }
  }

  function handleRetry() {
    if (isLoading || messages.length === 0) return;
    const failedContent = fallback?.failedContent ?? null;
    void requestReply(messages, failedContent);
  }

  function handleClear() {
    requestSeq.current += 1;
    setMessages([]);
    setInput("");
    setFallback(null);
    setIsLoading(false);
    setSuggestions(DEFAULT_SUGGESTED_QUESTIONS);
    setSources(CHAT_SOURCES);
    if (isOpen) inputRef.current?.focus();
  }

  const visibleSuggestions =
    suggestions[locale].length > 0
      ? suggestions[locale]
      : DEFAULT_SUGGESTED_QUESTIONS[locale];
  const showEmptyState = messages.length === 0 && !isFallback;
  const lastMessage = messages[messages.length - 1];
  const showFollowUpSuggestions =
    !isFallback &&
    !isLoading &&
    messages.length > 0 &&
    lastMessage?.role === "assistant";
  const canClear = messages.length > 0 || isFallback;
  const closeOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      setIsOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-label={isOpen ? copy.close : copy.open}
        aria-expanded={isOpen}
        aria-controls="rokto-guide-panel"
        className={cn(
          "fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[0_14px_32px_-12px_rgba(111,19,34,0.75)] transition-colors hover:bg-crimson-deep focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none sm:right-6 sm:bottom-6",
          isOpen && "hidden sm:inline-flex",
        )}
      >
        {isOpen ? (
          <X className="size-4" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-4" aria-hidden="true" />
        )}
        <span>{isOpen ? copy.closeShort : copy.launcher}</span>
      </button>

      {isOpen ? (
        <section
          id="rokto-guide-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="rokto-guide-title"
          onKeyDown={closeOnEscape}
          className="fixed inset-x-3 top-12 bottom-3 z-40 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-20px_rgba(29,25,24,0.5)] sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[24.5rem]"
        >
          <header className="flex items-start justify-between gap-2 border-b border-cream/10 bg-crimson-deep px-4 py-3.5 text-cream">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cream/10 text-[#F3C6C9]">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="rokto-guide-title"
                    className="font-display text-[1.15rem] leading-tight font-medium"
                  >
                    {copy.title}
                  </h2>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[0.58rem] font-bold tracking-[0.08em] uppercase",
                      isFallback
                        ? "bg-warning-soft text-warning"
                        : "bg-cream/15 text-cream/85",
                    )}
                  >
                    {isFallback ? copy.fallbackBadge : copy.aiBadge}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[0.7rem] text-cream/65">
                  {copy.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <div
                role="group"
                aria-label={copy.languageLabel}
                className="flex items-center rounded-lg bg-cream/10 p-0.5"
              >
                {(["en", "bn"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={locale === option}
                    onClick={() => setLocale(option)}
                    className={cn(
                      "rounded-md px-1.5 py-1 text-[0.65rem] font-bold transition-colors focus-visible:ring-2 focus-visible:ring-cream/50 focus-visible:outline-none",
                      locale === option
                        ? "bg-cream text-crimson-deep"
                        : "text-cream/70 hover:text-cream",
                    )}
                  >
                    {option === "en" ? "EN" : "বাংলা"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleClear}
                disabled={!canClear || isLoading}
                aria-label={copy.clear}
                title={copy.clear}
                className="flex size-8 items-center justify-center rounded-lg text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream focus-visible:ring-2 focus-visible:ring-cream/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={copy.close}
                title={copy.close}
                className="flex size-8 items-center justify-center rounded-lg text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream focus-visible:ring-2 focus-visible:ring-cream/50 focus-visible:outline-none"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            ref={bodyRef}
            aria-live="polite"
            className="flex-1 space-y-4 overflow-y-auto bg-background/60 px-4 py-4"
          >
            {showEmptyState ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <p className="text-sm leading-relaxed text-card-foreground">
                    {copy.intro}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {copy.introNote}
                  </p>
                </div>

                <div>
                  <p className="px-1 text-[0.66rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    {copy.suggestionsTitle}
                  </p>
                  <div className="mt-2 flex flex-col gap-2">
                    {visibleSuggestions.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => handleSend(question)}
                        disabled={isLoading}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-60"
                      >
                        <span>{question}</span>
                        <Send
                          className="size-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-border/80 bg-card/70 p-3">
                  <p className="text-[0.66rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    {copy.sourcesTitle}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {sources.map((source) => (
                      <li key={source.url}>
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
                        >
                          {source.title}
                          <ArrowUpRight
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {messages.map((message, index) =>
              message.role === "user" ? (
                <div key={`message-${index}`} className="flex justify-end">
                  <div className="max-w-[88%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm text-primary-foreground shadow-sm">
                    <span className="sr-only">{copy.you}: </span>
                    <p className="leading-relaxed break-words whitespace-pre-wrap">
                      {message.content}
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  key={`message-${index}`}
                  className="flex items-start gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                  >
                    <Sparkles className="size-3.5" />
                  </span>
                  <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm text-card-foreground shadow-sm">
                    <span className="sr-only">{copy.assistant}: </span>
                    <RichText text={message.content} />
                  </div>
                </div>
              ),
            )}

            {isLoading ? (
              <div className="flex items-start gap-2" role="status">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                >
                  <Loader2 className="size-3.5 animate-spin" />
                </span>
                <div className="rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground shadow-sm">
                  {copy.thinking}
                </div>
              </div>
            ) : null}

            {isFallback && fallback ? (
              <div className="space-y-3" role="status">
                <div className="rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold tracking-[0.08em] text-warning uppercase">
                        {copy.fallbackTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-foreground/80">
                        {copy.fallbackBody}
                      </p>
                      {fallback.reason ? (
                        <p className="mt-1.5 text-[0.7rem] leading-snug text-muted-foreground">
                          {fallback.reason}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {fallback.failedContent ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      disabled={isLoading}
                      className="mt-3 h-8 rounded-lg border-warning/30 bg-card px-3 text-xs font-semibold text-foreground hover:bg-card/80"
                    >
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                      {copy.retryAi}
                    </Button>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center gap-2">
                    <ClipboardList
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <p className="font-display text-[1.05rem] font-medium text-foreground">
                      {copy.faqTitle}
                    </p>
                  </div>
                  <dl className="mt-3 space-y-4">
                    {STATIC_FAQ.map((item) => (
                      <div
                        key={item.id}
                        className="border-t border-border/70 pt-3 first:border-t-0 first:pt-0"
                      >
                        <dt className="text-sm font-semibold text-foreground">
                          {item.question[locale]}
                        </dt>
                        <dd className="mt-1.5 text-[0.82rem] text-card-foreground">
                          <RichText text={item.answer[locale]} />
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-2 hover:underline"
                          >
                            {item.sourceLabel[locale]}
                            <ArrowUpRight
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            ) : null}

            {showFollowUpSuggestions ? (
              <div>
                <p className="px-1 text-[0.66rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                  {copy.suggestionsTitle}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {visibleSuggestions.slice(0, 4).map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => handleSend(question)}
                      disabled={isLoading}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-60"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <footer className="border-t border-border bg-card">
            <p className="border-b border-border/70 bg-warning-soft/70 px-4 py-2 text-[0.67rem] leading-snug text-foreground/80">
              {copy.disclaimer}
            </p>

            {!isFallback ? (
              <div className="px-3 py-3">
                <p className="mb-2 flex items-start gap-1.5 text-[0.68rem] leading-snug text-muted-foreground">
                  <ShieldCheck
                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{copy.privacyNotice}</span>
                </p>
                <form
                  onSubmit={handleSubmit}
                  className="flex items-end gap-2"
                >
                  <label htmlFor="rokto-guide-input" className="sr-only">
                    {copy.inputLabel}
                  </label>
                  <textarea
                    id="rokto-guide-input"
                    ref={inputRef}
                    rows={1}
                    maxLength={CHAT_MAX_MESSAGE_LENGTH}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleInputKeyDown}
                    disabled={isLoading}
                    placeholder={copy.inputPlaceholder}
                    className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-input bg-background/60 px-3 py-2.5 text-sm text-foreground shadow-[0_1px_2px_rgba(34,30,29,0.03)] placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none disabled:opacity-60"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={isLoading || input.trim().length === 0}
                    aria-label={copy.send}
                    title={copy.send}
                    className="size-10 shrink-0 rounded-xl bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.25)] hover:bg-crimson-deep disabled:opacity-50"
                  >
                    {isLoading ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </form>
                {input.length > CHAT_MAX_MESSAGE_LENGTH - 200 ? (
                  <p className="mt-1.5 text-right text-[0.66rem] text-muted-foreground">
                    {copy.charCount(input.length, CHAT_MAX_MESSAGE_LENGTH)}
                  </p>
                ) : null}
              </div>
            ) : null}
          </footer>
        </section>
      ) : null}
    </>
  );
}
