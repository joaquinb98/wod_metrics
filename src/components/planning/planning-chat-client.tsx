"use client";

import { useEffect, useRef, useState } from "react";
import { ProposedLogCard } from "@/components/planning/proposed-log-card";
import { ImageIcon, SendIcon, SparklesIcon } from "@/components/ui/app-icons";
import type { ProposedLog } from "@/server/planning/plan-log-parse";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  imagePreviewUrl?: string;
  proposedLogs?: ProposedLog[];
  logDismissed?: boolean;
};

type PendingImage = {
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
  base64: string;
  previewUrl: string;
  fileName: string;
};

const SUGGESTED_PROMPTS = [
  { title: "Build today’s WOD", prompt: "Generate a strength WOD for today" },
  { title: "Create a mixed session", prompt: "Give me a gymnastics + weightlifting WOD" },
  { title: "Improve a skill", prompt: "How can I improve my Clean and Jerk?" },
  { title: "Break a plateau", prompt: "My Squat is stalled — what should I do?" },
  { title: "Log a lift", prompt: "Today I did 2 rounds of 10 reps with 10 kg on bench press" },
  { title: "Log a run", prompt: "Today I ran 8.2 km in 42:18 easy pace" }
];

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_BYTES = 2_500_000;

function MessageBubble({
  message,
  messageIndex,
  onLogResolved
}: {
  message: ChatMessage;
  messageIndex: number;
  onLogResolved: (
    messageIndex: number,
    outcome: { status: "logged"; href: string; summary: string } | { status: "cancelled" }
  ) => void;
}) {
  const isUser = message.role === "user";
  const showCard =
    !isUser && !message.logDismissed && message.proposedLogs != null && message.proposedLogs.length > 0;

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser ? (
        <span className="mr-2 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-400 text-white">
          <SparklesIcon className="h-4 w-4" />
        </span>
      ) : null}
      <div
        className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
          isUser
            ? "rounded-br-md bg-blue-600 text-white shadow-lg shadow-blue-600/10"
            : "rounded-bl-md border border-slate-200/80 bg-slate-50/80 text-slate-900 dark:border-white/[0.07] dark:bg-white/[0.045] dark:text-slate-100"
        }`}
      >
        {isUser ? (
          <div className="space-y-2">
            {message.imagePreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={message.imagePreviewUrl}
                alt="Attached workout screenshot"
                className="max-h-48 rounded-xl border border-white/20 object-contain"
              />
            ) : null}
            {message.content ? <p className="whitespace-pre-wrap">{message.content}</p> : null}
          </div>
        ) : (
          <MarkdownMessage content={message.content} />
        )}
        {showCard
          ? message.proposedLogs!.map((log, i) => (
              <ProposedLogCard
                key={`${log.kind}-${i}`}
                log={log}
                onResolved={(outcome) => onLogResolved(messageIndex, outcome)}
              />
            ))
          : null}
      </div>
    </div>
  );
}

/** Very lightweight markdown-to-HTML for the assistant messages (bold, lists, headers). */
function MarkdownMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("#### ")) {
      elements.push(
        <h4 key={i} className="mt-2 mb-0.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
          {inlineFormat(line.slice(5))}
        </h4>
      );
    } else if (line.startsWith("### ")) {
      elements.push(
        <h3 key={i} className="mt-3 mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
          {inlineFormat(line.slice(4))}
        </h3>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2 key={i} className="mt-4 mb-1 text-sm font-bold text-slate-900 dark:text-slate-50">
          {inlineFormat(line.slice(3))}
        </h2>
      );
    } else if (line.startsWith("# ")) {
      elements.push(
        <h1 key={i} className="mt-4 mb-1 text-base font-bold text-slate-900 dark:text-slate-50">
          {inlineFormat(line.slice(2))}
        </h1>
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      const listItems: React.ReactNode[] = [];
      while (i < lines.length && (lines[i].startsWith("- ") || lines[i].startsWith("* "))) {
        listItems.push(<li key={i}>{inlineFormat(lines[i].slice(2))}</li>);
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-1 ml-4 list-disc space-y-0.5">
          {listItems}
        </ul>
      );
      continue;
    } else if (/^\d+\.\s/.test(line)) {
      const listItems: React.ReactNode[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        listItems.push(<li key={i}>{inlineFormat(lines[i].replace(/^\d+\.\s/, ""))}</li>);
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="my-1 ml-4 list-decimal space-y-0.5">
          {listItems}
        </ol>
      );
      continue;
    } else if (line.startsWith("---")) {
      elements.push(<hr key={i} className="my-3 border-slate-300 dark:border-slate-600" />);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(
        <p key={i} className="my-0.5">
          {inlineFormat(line)}
        </p>
      );
    }
    i++;
  }

  return <div className="space-y-0">{elements}</div>;
}

function inlineFormat(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className="rounded bg-slate-200 px-1 text-xs dark:bg-slate-700">
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a key={idx} href={linkMatch[2]} className="font-semibold text-blue-600 underline dark:text-cyan-300">
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

function readFileAsPendingImage(file: File): Promise<PendingImage> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_MIME.has(file.type)) {
      reject(new Error("Use a JPEG, PNG, WEBP, or GIF screenshot."));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error("Image is too large (max ~2.5 MB)."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const match = result.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        reject(new Error("Could not read image."));
        return;
      }
      resolve({
        mimeType: match[1] as PendingImage["mimeType"],
        base64: match[2],
        previewUrl: result,
        fileName: file.name
      });
    };
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

export function PlanningChatClient() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, pendingImage]);

  async function sendMessage(text: string, image: PendingImage | null = pendingImage) {
    const trimmed = text.trim();
    if ((!trimmed && !image) || loading) return;

    const displayContent =
      trimmed ||
      (image ? "Extract any completed workout (run summary or CrossFit whiteboard) from this image." : "");
    const userMsg: ChatMessage = {
      role: "user",
      content: displayContent,
      imagePreviewUrl: image?.previewUrl
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setPendingImage(null);
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/planning/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          ...(image
            ? {
                image: {
                  mimeType: image.mimeType,
                  base64: image.base64
                }
              }
            : {})
        })
      });

      const json = (await res.json()) as {
        reply?: string;
        error?: string;
        proposedLogs?: ProposedLog[];
      };
      if (!res.ok) {
        throw new Error(json.error ?? res.statusText);
      }

      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: json.reply ?? "",
          proposedLogs: json.proposedLogs
        }
      ]);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Request failed";
      setError(
        message.includes("OPENAI_API_KEY") || message.includes("disabled")
          ? "AI Coach is temporarily unavailable. Please try again later."
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input, pendingImage);
    }
  }

  async function handleFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    setError(null);
    try {
      const pending = await readFileAsPendingImage(file);
      setPendingImage(pending);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not attach image.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleLogResolved(
    messageIndex: number,
    outcome: { status: "logged"; href: string; summary: string } | { status: "cancelled" }
  ) {
    setMessages((prev) => {
      const next = prev.map((msg, i) =>
        i === messageIndex ? { ...msg, logDismissed: true, proposedLogs: undefined } : msg
      );
      if (outcome.status === "logged") {
        next.push({
          role: "assistant",
          content: `${outcome.summary} [View log](${outcome.href})`
        });
      } else {
        next.push({
          role: "assistant",
          content: "Okay — I discarded that log draft. Tell me if you want to adjust anything."
        });
      }
      return next;
    });
  }

  const isEmpty = messages.length === 0;
  const canSend = Boolean(input.trim() || pendingImage) && !loading;

  return (
    <div className="flex h-full min-h-[520px] flex-col gap-4">
      {isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-7 py-6 sm:py-10">
          <div className="max-w-xl text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-cyan-300">
              <SparklesIcon className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-xl font-black tracking-tight text-slate-950 dark:text-white">What are we working on?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Build a session, log a lift/run in plain language, or attach a run screenshot or CrossFit whiteboard photo.
            </p>
          </div>
          <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
            {SUGGESTED_PROMPTS.map((suggestion) => (
              <button
                key={suggestion.prompt}
                type="button"
                onClick={() => void sendMessage(suggestion.prompt, null)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/70 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-600 hover:shadow-md dark:border-white/[0.08] dark:bg-white/[0.035] dark:text-slate-300 dark:hover:border-cyan-400/30 dark:hover:text-cyan-300"
              >
                {suggestion.title}
                <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-current">→</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-4 overflow-y-auto px-1 py-2">
          {messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} messageIndex={i} onLogResolved={handleLogResolved} />
          ))}
          {loading && (
            <div className="flex justify-start">
              <span className="mr-2 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-400 text-white">
                <SparklesIcon className="h-4 w-4" />
              </span>
              <div className="rounded-2xl rounded-bl-md border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-sm text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.045] dark:text-slate-400">
                <span className="animate-pulse">
                  {pendingImage || messages[messages.length - 1]?.imagePreviewUrl
                    ? "Reading your workout photo…"
                    : "Reviewing your training data…"}
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/[0.08] dark:text-rose-300">
          {error}
        </p>
      )}

      <div>
        {pendingImage ? (
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pendingImage.previewUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">{pendingImage.fileName}</p>
              <p className="text-[11px] text-slate-500">Will be parsed as a run or whiteboard workout</p>
            </div>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200 dark:hover:bg-white/10"
            >
              Remove
            </button>
          </div>
        ) : null}

        <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-900/5 transition focus-within:border-blue-400 dark:border-white/10 dark:bg-white/[0.045] dark:shadow-black/10 dark:focus-within:border-cyan-400/40">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void handleFileChange(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 dark:border-white/10 dark:hover:bg-white/[0.06] dark:hover:text-white"
            aria-label="Attach workout photo"
            title="Attach run screenshot or CrossFit whiteboard"
          >
            <ImageIcon className="h-4 w-4" />
          </button>
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              pendingImage
                ? "Optional caption… then send"
                : "Ask AI Coach, or attach a run / whiteboard photo…"
            }
            disabled={loading}
            className="min-h-12 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none disabled:opacity-60 dark:text-slate-100 dark:placeholder-slate-500"
          />
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setPendingImage(null);
                setError(null);
              }}
              disabled={loading}
              className="mb-0.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:hover:bg-white/[0.06] dark:hover:text-white"
            >
              New chat
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void sendMessage(input, pendingImage)}
            disabled={!canSend}
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <SendIcon className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-600">
          Attach a run screenshot or CrossFit whiteboard photo to auto-propose logs — confirm before they save.
        </p>
      </div>
    </div>
  );
}
