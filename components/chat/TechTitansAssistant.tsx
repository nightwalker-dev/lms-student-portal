"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Globe,
  Heart,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

type BotLanguage = "auto" | "en" | "roman_ur" | "ur" | "ar" | "es";
type BotEngineMode = "concierge" | "academic" | "career" | "cybersec";
type MascotMood =
  | "idle"
  | "thinking"
  | "happy"
  | "helpful"
  | "celebrate"
  | "guard";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  rtl?: boolean;
  reaction?: "like" | "love" | null;
  engineBadge?: string;
}

const ENGINE_MODES: Array<{
  id: BotEngineMode;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "concierge", label: "Titan Core v3", short: "Core v3", icon: Sparkles },
  { id: "academic", label: "Academic Tutor", short: "Tutor", icon: BookOpen },
  { id: "career", label: "Career & Certs", short: "Career", icon: Award },
  { id: "cybersec", label: "Security & Ops", short: "SecOps", icon: ShieldCheck },
];

const LANGUAGE_OPTIONS: Array<{ id: BotLanguage; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "en", label: "EN" },
  { id: "roman_ur", label: "Roman Urdu" },
  { id: "ur", label: "اردو" },
  { id: "ar", label: "العربية" },
  { id: "es", label: "ES" },
];

const QUICK_COMMANDS = [
  { cmd: "/status", label: "/status" },
  { cmd: "/studyplan", label: "/studyplan" },
  { cmd: "/security", label: "/security" },
];

const INITIAL_SUGGESTIONS = [
  "Who am I & what's live in the portal?",
  "Course image aur Google Drive link kaise lagayein?",
  "کورس میں تصویر اور مواد کیسے شامل کریں؟",
  "How do themes, 3D avatars & click sounds work?",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  sender: "bot",
  engineBadge: "Titan Core v3",
  text: "Assalam-o-Alaikum! I'm TitanBot v3 — switch between Core Concierge, Academic Tutor, Career Coach, or Security Copilot above, run /status or /studyplan, or ask anything about Tech Titans in English, Roman Urdu, اردو, العربية, or Español!",
};

function MascotAvatar({
  size = 40,
  mood = "idle",
}: {
  size?: number;
  mood?: MascotMood;
}) {
  const ringClass =
    mood === "guard"
      ? "ring-amber-400"
      : mood === "celebrate"
        ? "ring-emerald-400"
        : mood === "thinking"
          ? "ring-sky-300 animate-pulse"
          : "ring-white/60";

  return (
    <span
      style={{ width: size, height: size }}
      className={`relative inline-block shrink-0 overflow-hidden rounded-full ring-2 ${ringClass} shadow-sm`}
    >
      <Image
        src="/brand/titanbot-mascot.jpg"
        alt="TitanBot 3D Mascot"
        fill
        sizes={`${size}px`}
        className="object-cover"
      />
    </span>
  );
}

export function TechTitansAssistant() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [language, setLanguage] = useState<BotLanguage>("auto");
  const [engineMode, setEngineMode] = useState<BotEngineMode>("concierge");
  const [mood, setMood] = useState<MascotMood>("idle");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [suggestions, setSuggestions] =
    useState<string[]>(INITIAL_SUGGESTIONS);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, busy, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        window.dispatchEvent(
          new CustomEvent("ttsp:sound", { detail: "modalClose" })
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function toggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      window.dispatchEvent(
        new CustomEvent("ttsp:sound", {
          detail: next ? "modalOpen" : "modalClose",
        })
      );
      return next;
    });
    setShowBubble(false);
  }

  function toggleReaction(msgId: string, kind: "like" | "love") {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, reaction: m.reaction === kind ? null : kind }
          : m
      )
    );
    setMood("celebrate");
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "success" }));
  }

  function speakMessage(msg: ChatMessage) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(msg.text);
    utter.rate = 1.02;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  }

  async function copyMessage(msg: ChatMessage) {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const isRtlInput = /[\u0600-\u06FF]/.test(trimmed);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      rtl: isRtlInput,
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: (m.sender === "user" ? "user" : "assistant") as
        | "user"
        | "assistant",
      content: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);
    setMood("thinking");

    const activeEngine =
      ENGINE_MODES.find((e) => e.id === engineMode)?.label ?? "Titan Core v3";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          engineMode,
          history: historyPayload,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        mood?: MascotMood;
        language?: string;
        suggestions?: string[];
        error?: { message?: string };
      };

      const replyText =
        json.reply ??
        json.error?.message ??
        "Sorry, I couldn't reach TitanBot right now.";
      const isRtlReply =
        json.language === "ur" ||
        json.language === "ar" ||
        /[\u0600-\u06FF]/.test(replyText);

      setMood(json.mood ?? "happy");
      if (json.suggestions && json.suggestions.length > 0) {
        setSuggestions(json.suggestions);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: replyText,
          rtl: isRtlReply,
          reaction: null,
          engineBadge: activeEngine,
        },
      ]);
    } catch {
      setMood("guard");
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: "Network error — please try again.",
          engineBadge: activeEngine,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-20 right-4 z-[65] flex flex-col items-end lg:bottom-6 lg:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            aria-label="TitanBot v3 Multi-Engine Tech Titans Assistant"
            className="mb-3 flex h-[565px] w-[min(94vw,420px)] flex-col overflow-hidden rounded-3xl border border-white/40 bg-white/95 backdrop-blur-2xl shadow-[0_24px_60px_-15px_rgba(11,15,20,0.34)]"
          >
            {/* Header + Multi-Engine Selector + Language Bar */}
            <div className="bg-gradient-to-r from-[#071320] via-[#0B3B5E] to-[#0E5E47] px-4 py-3 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <motion.div
                    key={mood}
                    initial={reduce ? false : { scale: 0.9 }}
                    animate={{ scale: 1 }}
                  >
                    <MascotAvatar size={40} mood={mood} />
                  </motion.div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold leading-tight">
                        TitanBot AI
                      </p>
                      <span className="rounded-full bg-emerald-400/20 border border-emerald-300/30 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-200">
                        v3 Multi-Engine
                      </span>
                    </div>
                    <p className="text-[11px] text-white/80">
                      {busy
                        ? "Synthesizing live portal telemetry..."
                        : "4 AI Personas · 6 Languages · Live DB"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Reset chat"
                    aria-label="Reset conversation"
                    onClick={() => {
                      setMessages([INITIAL_MESSAGE]);
                      setSuggestions(INITIAL_SUGGESTIONS);
                      setMood("idle");
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Close assistant"
                    onClick={toggleOpen}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 4 Selectable AI Engine Modes */}
              <div className="mt-2.5 grid grid-cols-4 gap-1">
                {ENGINE_MODES.map((m) => {
                  const Icon = m.icon;
                  const active = engineMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setEngineMode(m.id)}
                      className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[10px] font-semibold transition cursor-pointer ${
                        active
                          ? "bg-white text-[#0B0F14] shadow-xs"
                          : "bg-white/12 text-white/85 hover:bg-white/20"
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span className="truncate">{m.short}</span>
                    </button>
                  );
                })}
              </div>

              {/* Language Selector Chips */}
              <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
                <Globe className="mr-1 h-3.5 w-3.5 shrink-0 text-white/80" />
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setLanguage(lang.id)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                        active
                          ? "bg-sky-300 text-[#071320]"
                          : "bg-white/12 text-white/90 hover:bg-white/20"
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-[#F7F7F7] p-4"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={
                    m.sender === "user"
                      ? "ml-auto max-w-[85%]"
                      : "mr-auto flex max-w-[93%] items-start gap-2"
                  }
                >
                  {m.sender === "bot" ? (
                    <>
                      <div className="mt-0.5">
                        <MascotAvatar size={28} mood={mood} />
                      </div>
                      <div className="space-y-1 min-w-0">
                        {m.engineBadge && (
                          <span className="inline-block rounded-full bg-[#0090D0]/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0090D0]">
                            {m.engineBadge}
                          </span>
                        )}
                        <div
                          dir={m.rtl ? "rtl" : "ltr"}
                          className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#0B0F14] shadow-xs"
                        >
                          {m.text}
                        </div>

                        {/* Message Reactions, TTS Voice & Actions */}
                        <div className="flex flex-wrap items-center gap-1 pl-1">
                          <button
                            type="button"
                            onClick={() => toggleReaction(m.id, "like")}
                            aria-label="Helpful"
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                              m.reaction === "like"
                                ? "bg-[#0090D0]/15 text-[#0090D0]"
                                : "text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                            <span>Helpful</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleReaction(m.id, "love")}
                            aria-label="Love this answer"
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                              m.reaction === "love"
                                ? "bg-rose-500/15 text-rose-600"
                                : "text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                            }`}
                          >
                            <Heart className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakMessage(m)}
                            aria-label="Read reply aloud"
                            title="Read aloud"
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-slate-200/60 hover:text-[#0090D0] cursor-pointer"
                          >
                            {speakingId === m.id ? (
                              <VolumeX className="h-3 w-3 text-[#17996A]" />
                            ) : (
                              <Volume2 className="h-3 w-3" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => copyMessage(m)}
                            aria-label="Copy reply"
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 cursor-pointer"
                          >
                            {copiedId === m.id ? (
                              <Check className="h-3 w-3 text-[#17996A]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>

                          {m.id !== "welcome" && (
                            <button
                              type="button"
                              onClick={() =>
                                sendMessage(
                                  "Explain that more simply step by step"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-slate-200/60 hover:text-[#0090D0] cursor-pointer"
                            >
                              <RefreshCw className="h-2.5 w-2.5" />
                              <span>Simpler</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div
                      dir={m.rtl ? "rtl" : "ltr"}
                      className="rounded-2xl rounded-br-sm bg-[#0090D0] px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-xs"
                    >
                      {m.text}
                    </div>
                  )}
                </div>
              ))}

              {busy && (
                <div className="mr-auto inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0090D0]" />
                  <span>TitanBot v3 is crafting an answer...</span>
                </div>
              )}

              {!busy && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap gap-1">
                    {QUICK_COMMANDS.map((c) => (
                      <button
                        key={c.cmd}
                        type="button"
                        onClick={() => sendMessage(c.cmd)}
                        className="rounded-full bg-[#17996A]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#106E4D] hover:bg-[#17996A]/20 cursor-pointer"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {suggestions.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendMessage(q)}
                          className="rounded-full border border-[#0090D0]/25 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0090D0] hover:bg-[#0090D0]/8 cursor-pointer text-left"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                dir={language === "ur" || language === "ar" ? "rtl" : "ltr"}
                placeholder={
                  language === "ur"
                    ? "ٹیک ٹائٹنز کے بارے میں پوچھیں..."
                    : language === "roman_ur"
                      ? "Tech Titans portal ke baray mein poochein..."
                      : "Ask TitanBot v3 or type /status..."
                }
                className="h-10 flex-1 rounded-full border border-slate-200 bg-[#FAFAFA] px-3.5 text-xs text-[#0B0F14] outline-none focus:border-[#0090D0] focus:bg-white"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0090D0] text-white transition hover:bg-[#007BB3] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Speech Bubble + Floating 3D Mascot Launcher */}
      <div className="flex items-center gap-2.5">
        <AnimatePresence>
          {!open && showBubble && (
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#0B0F14] shadow-md"
            >
              <span className="h-2 w-2 rounded-full bg-[#17996A] animate-pulse" />
              <button
                type="button"
                onClick={toggleOpen}
                className="hover:text-[#0090D0] cursor-pointer"
              >
                TitanBot v3 AI (4 Modes · EN/اردو)
              </button>
              <button
                type="button"
                aria-label="Dismiss hint"
                onClick={() => setShowBubble(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          animate={!open && !reduce ? { y: [0, -4, 0] } : { y: 0 }}
          transition={
            !open && !reduce
              ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
              : undefined
          }
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.94 }}
          onClick={toggleOpen}
          aria-label="Open TitanBot v3 Tech Titans AI Assistant"
          className="relative flex h-15 w-15 items-center justify-center rounded-full bg-gradient-to-br from-[#0090D0] via-[#0B7AB5] to-[#17996A] p-0.5 text-white shadow-[0_14px_30px_rgba(0,144,208,0.42)] ring-4 ring-white cursor-pointer"
        >
          {open ? (
            <X className="h-6 w-6" />
          ) : (
            <Image
              src="/brand/titanbot-mascot.jpg"
              alt="TitanBot 3D Mascot"
              width={56}
              height={56}
              className="h-full w-full rounded-full object-cover"
            />
          )}
        </motion.button>
      </div>
    </div>
  );
}
