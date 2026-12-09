import {
  lazy,
  Suspense,
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { chatUrlFromReply, withoutRepeatedChatLink } from "../services/connectionChat";
import { translatePrefill, translateUiText, useLanguage } from "../i18n/LanguageContext";
import ChatWindowLink from "./ChatWindowLink";
import "./ChatBox.css";

const MessageMarkdown = lazy(() => import("./MessageMarkdown"));

export type ChatBoxVariant = "default" | "compact";
export type ChatBoxDensity = "compact" | "standard" | "comfortable";
export type ChatBoxLayoutMode = "standard" | "split" | "overlay";

export type ChatBoxUser = {
  id: string;
  name: string;
  avatarUrl?: string;
};

export type ChatBoxAttachment = {
  id: string;
  name: string;
  size: number;
  type: string;
  file: File;
};

export type ChatBoxMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
  attachments?: ChatBoxAttachment[];
  streaming?: boolean;
};

export type ChatBoxConversation = {
  id: string;
  title: string;
  subtitle?: string;
  messages: ChatBoxMessage[];
};

export type ChatBoxAdapter = {
  sendMessage: (args: {
    conversationId: string;
    message: string;
    attachments: ChatBoxAttachment[];
    onChunk: (chunk: string) => void;
    onReplace?: (text: string) => void;
  }) => Promise<void>;
};

export type ChatBoxFeatures = {
  conversationList?: boolean;
  conversationHeader?: boolean;
  attachments?: boolean;
  suggestions?: boolean;
  scrollToBottom?: boolean;
  helperText?: boolean;
  autoScroll?: boolean;
};

type ChatBoxProps = {
  adapter: ChatBoxAdapter;
  currentUser: ChatBoxUser;
  members: ChatBoxUser[];
  initialConversations: ChatBoxConversation[];
  activeConversationId: string;
  onActiveConversationChange: (conversationId: string) => void;
  variant?: ChatBoxVariant;
  density?: ChatBoxDensity;
  layoutMode?: ChatBoxLayoutMode;
  suggestions?: string[];
  suggestionsAutoSubmit?: boolean;
  features?: ChatBoxFeatures;
  sx?: React.CSSProperties;
  headerTitle?: string;
  headerSubtitle?: string;
  headerAction?: ReactNode;
  emptyState?: ReactNode;
  helperText?: string;
  inputPlaceholder?: string;
  busy?: boolean;
  onBeforeSend?: (message: string) => boolean;
  resumeMessage?: { id: string; text: string; replaceLast?: boolean } | null;
  onMessagesChange?: (conversationId: string, messages: ChatBoxMessage[]) => void;
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function CodeBlock({
  className,
  children,
  ...props
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const language = match ? match[1] : "";
  const codeString = String(children || "").replace(/\n$/, "");
  const isInline = !match && !String(children).includes("\n");

  if (isInline) {
    return (
      <code className="cb-inline-code" {...props}>
        {children}
      </code>
    );
  }

  const handleCopy = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(codeString).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => {});
    }
  };

  return (
    <div className="cb-code-block">
      <div className="cb-code-header">
        <span className="cb-code-lang">{language || "code"}</span>
        <button
          type="button"
          className="cb-code-copy"
          onClick={handleCopy}
          aria-label={t("Copy code", "కోడ్ కాపీ చేయండి")}
        >
          {copied ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6 9 17l-5-5" /></svg>
              <span>{t("Copied!", "కాపీ అయింది!")}</span>
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
              <span>{t("Copy code", "కోడ్ కాపీ చేయండి")}</span>
            </>
          )}
        </button>
      </div>
      <pre className="cb-code-pre">
        <code className={className} {...props}>
          {codeString}
        </code>
      </pre>
    </div>
  );
}

const markdownComponents = {
  code: CodeBlock,
  table: ({ children, ...props }: any) => (
    <div className="cb-table-wrapper">
      <table {...props}>{children}</table>
    </div>
  ),
  a: ({ href, children, node: _node, ...props }: any) => {
    const telugu = document.documentElement.lang === "te";
    const label = textOf(children).trim();
    // A bare URL (label is the URL itself) becomes a tidy "open link" button instead of raw text.
    if (href && /^https?:\/\//i.test(label)) {
      let host = label;
      try { host = new URL(href).hostname.replace(/^www\./, ""); } catch { /* keep the raw label */ }
      return (
        <a className="cb-link-card" href={href} target="_blank" rel="noopener noreferrer" title={href} {...props}>
          <span className="cb-link-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
          </span>
          <span className="cb-link-copy"><strong>{host}</strong><small>{telugu ? "కొత్త ట్యాబ్‌లో తెరవండి" : "Open in a new tab"}</small></span>
          <svg className="cb-link-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
        </a>
      );
    }
    // The "chat window" link after a partner is connected: a clear button, opened only on click.
    if (href && label === "Open chat window") {
      return (
        <a className="cb-chat-cta" href={href} target="_blank" rel="noopener noreferrer" {...props}>
          <span className="cb-chat-cta-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11a8 8 0 0 1-8 8H7l-4 3V7a5 5 0 0 1 5-5h5a8 8 0 0 1 8 9Z" /></svg>
          </span>
          <span className="cb-chat-cta-copy"><strong>{telugu ? "చాట్ విండో తెరవండి" : "Open chat window"}</strong><small>{telugu ? "మీ భాగస్వామితో నేరుగా మాట్లాడండి" : "Talk to your partner directly"}</small></span>
          <svg className="cb-chat-cta-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" /></svg>
        </a>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  },
  img: ({ src, alt, ...props }: any) => (
    <img src={src} alt={alt || "Image"} className="cb-markdown-img" loading="lazy" {...props} />
  ),
};

// Rotating journey stages keep longer responses feeling active without inventing a percentage.
const THINKING_TERMS = [
  "Reviewing your request",
  "Processing your request",
  "Preparing your response",
];

function ThinkingIndicator({ longer }: { longer: boolean }) {
  const { isTelugu, t } = useLanguage();
  const [index, setIndex] = useState(() => Math.floor(Math.random() * THINKING_TERMS.length));
  useEffect(() => {
    const timer = window.setInterval(() => setIndex(current => (current + 1) % THINKING_TERMS.length), 2400);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="cb-response-loader" role="status" aria-label={t("OXY AI is preparing a response", "OXY AI సమాధానాన్ని సిద్ధం చేస్తోంది")}>
      <div className="cb-generation-copy">
        <span key={index} className="cb-thinking-text">{isTelugu ? [
          "మీ అభ్యర్థనను పరిశీలిస్తున్నాను",
          "మీ అభ్యర్థనను ప్రాసెస్ చేస్తున్నాను",
          "మీ సమాధానాన్ని సిద్ధం చేస్తున్నాను",
        ][index] : THINKING_TERMS[index]}</span>
        <span className="cb-journey-progress" aria-hidden="true">
          <i className="cb-journey-node cb-journey-node-one" />
          <i className="cb-journey-node cb-journey-node-two" />
          <i className="cb-journey-node cb-journey-node-three" />
          <span className="cb-journey-runner">
            <svg viewBox="0 0 24 24" fill="none"><path d="m12 4 2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
          </span>
        </span>
      </div>
      {longer && <span className="cb-thinking-note">{t("Still working—finding the most useful answer", "ఇంకా పరిశీలిస్తున్నాను—మీకు అత్యంత ఉపయోగకరమైన సమాధానాన్ని సిద్ధం చేస్తున్నాను")}</span>}
    </div>
  );
}

// Flattens React markdown children to plain text.
function textOf(node: any): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return textOf(node.props?.children);
}

const initialsOf = (name: string) =>
  name.replace(/^(mr|mrs|ms|dr|rtn|prof)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "•";

/**
 * "Name — Role" lists (the people the agent suggests) render as pickable cards.
 * Any other ordered list stays a normal list. Without onPick the cards are read-only.
 */
type PickPersonState = {
  onPick: (name: string) => void;
  connections: Map<string, string>;
  busy: boolean;
};

const PickPersonContext = createContext<PickPersonState | undefined>(undefined);

const peopleMarkdownComponents = {
    ...markdownComponents,
    ol: ({ children, ...props }: any) => {
      const picker = useContext(PickPersonContext);
      const telugu = document.documentElement.lang === "te";
      const items = Children.toArray(children).filter(isValidElement) as any[];
      const people = items.length > 0 && items.every(item => /\s[—–-]\s/.test(textOf(item.props.children)));
      if (!people) return <ol {...props}>{children}</ol>;
      return (
        <div className="cb-people" role="list">
          {items.map((item, index) => {
            const [name, ...rest] = textOf(item.props.children).trim().split(/\s[—–-]\s/);
            const chatUrl = picker?.connections.get(name.trim().toLowerCase());
            const connected = Boolean(chatUrl);
            const role = rest.join(" — ").trim();
            // Long specialty lists ("A, B, C, …") become short tags instead of a wall of text.
            const tags = role.split(/\s*,\s*/).map(tag => tag.trim()).filter(Boolean);
            const body = (
              <>
                <span className="cb-person-avatar" aria-hidden="true">{initialsOf(name)}</span>
                <span className="cb-person-copy">
                  <strong>{name.trim()}</strong>
                  {tags.length > 0 && (
                    <span className="cb-person-tags">
                      {tags.slice(0, 3).map(tag => <em key={tag}>{tag}</em>)}
                      {tags.length > 3 && <em className="is-more" title={tags.slice(3).join(", ")}>+{tags.length - 3} {telugu ? "మరిన్ని" : "more"}</em>}
                    </span>
                  )}
                </span>
                {picker && <span className="cb-person-cta">{connected ? (telugu ? "కనెక్ట్ అయ్యారు" : "Connected") : (telugu ? "కనెక్ట్ అవ్వండి" : "Connect")}{!connected && <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" /></svg>}</span>}
              </>
            );
            return picker ? (
              <div key={index} role="listitem" className="cb-person-row">
                <button type="button" className={`cb-person${connected ? " is-connected" : ""}`} style={{ animationDelay: `${index * 70}ms` }} disabled={connected || picker.busy} onClick={() => picker.onPick(name.trim())} aria-label={connected ? `Already connected with ${name.trim()}` : `Connect with ${name.trim()}`}>{body}</button>
                {chatUrl && <ChatWindowLink href={chatUrl} partnerName={name.trim()} />}
              </div>
            ) : (
              <div key={index} role="listitem" className="cb-person is-static" style={{ animationDelay: `${index * 70}ms` }}>{body}</div>
            );
          })}
        </div>
      );
    },
};

function filterIntroMessages(msgs: ChatBoxMessage[] = []): ChatBoxMessage[] {
  return msgs.filter(
    (m) =>
      !m.content.startsWith("You selected ") &&
      !m.content.includes("Tell me what you want to do next") &&
      !m.content.includes("Tell me what you need at this stage")
  );
}

export default function ChatBox({
  adapter,
  currentUser,
  members,
  initialConversations,
  activeConversationId,
  onActiveConversationChange,
  variant = "default",
  density = "standard",
  layoutMode = "standard",
  suggestions = [],
  suggestionsAutoSubmit = false,
  features = {},
  sx,
  headerTitle,
  headerSubtitle,
  headerAction,
  emptyState,
  helperText = "AI responses can contain mistakes. Verify important information.",
  inputPlaceholder = "Ask anything...",
  busy = false,
  onMessagesChange,
  onBeforeSend,
  resumeMessage,
}: ChatBoxProps) {
  const { isTelugu, t } = useLanguage();
  const translatedPlaceholder = translateUiText(inputPlaceholder);
  const visiblePlaceholder = isTelugu ? (translatedPlaceholder === inputPlaceholder ? "ఈ జర్నీ గురించి అడగండి…" : translatedPlaceholder) : inputPlaceholder;
  const cleanInitialConversations = useMemo(
    () =>
      initialConversations.map((c) => ({
        ...c,
        messages: filterIntroMessages(c.messages),
      })),
    [initialConversations]
  );
  const [conversations, setConversations] = useState(cleanInitialConversations);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<ChatBoxAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [waitingLonger, setWaitingLonger] = useState(false);
  const [sendError, setSendError] = useState("");
  useEffect(() => {
    if (!sending) { setWaitingLonger(false); return; }
    const timer = setTimeout(() => setWaitingLonger(true), 8000);
    return () => clearTimeout(timer);
  }, [sending]);
  const [showConversationList, setShowConversationList] = useState(false);
  const [showJumpButton, setShowJumpButton] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [likedMessageIds, setLikedMessageIds] = useState<Record<string, boolean>>({});

  const handleCopyMessage = (id: string, text: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedMessageId(id);
        setTimeout(() => setCopiedMessageId(null), 2000);
      }).catch(() => {});
    }
  };

  const toggleLikeMessage = (id: string) => {
    setLikedMessageIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resumedId = useRef("");
  const conversationsRef = useRef(cleanInitialConversations);

  // Auto-resize composer textarea as user types or picks suggestions
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [input]);

  // Voice input: dictate into the composer, then edit the text before sending.
  const SpeechRecognitionCtor: any =
    typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined;
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef<any>(null);

  function stopVoice() {
    try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
  }

  function toggleVoice() {
    if (!SpeechRecognitionCtor) return;
    if (listening) { stopVoice(); return; }
    setVoiceError("");
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = isTelugu ? "te-IN" : "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    const base = input.trim() ? input.trim() + " " : "";
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setInput((base + transcript).slice(0, 4000));
    };
    recognition.onerror = (event: any) => {
      const code = event?.error;
      if (code === "not-allowed" || code === "service-not-allowed") setVoiceError(t("Microphone access is blocked. Allow it in your browser settings and try again.", "మైక్రోఫోన్ అనుమతి బ్లాక్ అయింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతించి మళ్లీ ప్రయత్నించండి."));
      else if (code === "no-speech") setVoiceError(t("I didn't hear anything. Tap the mic and try again.", "మీ మాట వినిపించలేదు. మైక్ నొక్కి మళ్లీ మాట్లాడండి."));
      else if (code !== "aborted") setVoiceError(t("Voice input stopped. Please try again.", "వాయిస్ ఇన్‌పుట్ ఆగిపోయింది. మళ్లీ ప్రయత్నించండి."));
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      inputRef.current?.focus();
    };
    recognitionRef.current = recognition;
    try { recognition.start(); setListening(true); } catch { setListening(false); }
  }

  useEffect(() => () => { try { recognitionRef.current?.abort(); } catch { /* ignore */ } }, []);

  function speakResponse(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
    const plain = text.replace(/https?:\/\/\S+/g, "").replace(/[*_`#>|\[\]()~-]/g, " ").replace(/\s+/g, " ").trim();
    if (!plain) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.lang = isTelugu ? "te-IN" : "en-IN";
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(voice => voice.lang.toLowerCase().startsWith(isTelugu ? "te" : "en-in"));
    if (preferred) utterance.voice = preferred;
    utterance.rate = isTelugu ? 0.92 : 1;
    window.speechSynthesis.speak(utterance);
  }

  const activeConversation = useMemo(
    () =>
      conversations.find((item) => item.id === activeConversationId) ||
      conversations[0],
    [conversations, activeConversationId]
  );

  useEffect(() => {
    if (!sending) {
      conversationsRef.current = cleanInitialConversations;
      setConversations(cleanInitialConversations);
    }
  }, [cleanInitialConversations, sending]);

  useEffect(() => {
    if (!features.autoScroll) return;
    const el = scrollerRef.current;
    if (!el) return;
    const isStreaming = activeConversation?.messages?.some((m) => m.streaming);
    requestAnimationFrame(() => {
      if (isStreaming) {
        el.scrollTop = el.scrollHeight;
      } else {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      }
    });
  }, [activeConversation?.messages, features.autoScroll]);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, [activeConversationId]);

  const updateConversationMessages = (
    conversationId: string,
    updater: (messages: ChatBoxMessage[]) => ChatBoxMessage[]
  ) => {
    let changedMessages: ChatBoxMessage[] | undefined;
    const next = conversationsRef.current.map((conversation) => {
      if (conversation.id !== conversationId) return conversation;
      changedMessages = updater(filterIntroMessages(conversation.messages));
      return { ...conversation, messages: changedMessages };
    });
    conversationsRef.current = next;
    setConversations(next);
    // Notify the parent outside a state updater/render, including rapid stream chunks.
    if (changedMessages) onMessagesChange?.(conversationId, changedMessages);
  };

  async function submit(messageOverride?: string, replaceLast = false) {
    const message = (messageOverride ?? input).trim();
    if (!message || sending || busy || !activeConversation) return;
    if (onBeforeSend && !onBeforeSend(message)) { setInput(message); return; }
    if (recognitionRef.current) { try { recognitionRef.current.abort(); } catch { /* ignore */ } }

    const conversationId = activeConversation.id;
    const selectedAttachments = attachments;
    const userMessage: ChatBoxMessage = {
      id: makeId("user"),
      role: "user",
      content: message,
      attachments: selectedAttachments,
      createdAt: new Date().toISOString(),
    };
    const assistantId = makeId("assistant");

    // Resuming after login: replace the unanswered "please log in" exchange
    // instead of showing the same user message twice.
    const dropTrailingExchange = (messages: ChatBoxMessage[]) => {
      if (!replaceLast) return messages;
      const last = messages[messages.length - 1], prev = messages[messages.length - 2];
      return last?.role === "assistant" && prev?.role === "user" && prev.content.trim() === message
        ? messages.slice(0, -2)
        : messages;
    };
    updateConversationMessages(conversationId, (messages) => [
      ...dropTrailingExchange(filterIntroMessages(messages)),
      userMessage,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        streaming: true,
        createdAt: new Date().toISOString(),
      },
    ]);

    setInput("");
    setSendError("");
    setAttachments([]);
    setSending(true);

    // Paced drain: network chunks arrive in bursts, so queue them and reveal a
    // steady amount per frame. Larger backlogs drain faster so we never lag far
    // behind the server, and the tail finishes smoothly once the stream ends.
    let pendingText = "", frame = 0, drainWaiters: Array<() => void> = [];
    const append = (text: string) =>
      updateConversationMessages(conversationId, messages => messages.map(item => item.id === assistantId ? { ...item, content: item.content + text, streaming: true } : item));
    const settle = () => { const waiters = drainWaiters; drainWaiters = []; waiters.forEach(resolve => resolve()); };
    const tick = () => {
      frame = 0;
      if (!pendingText) { settle(); return; }
      let count = Math.min(pendingText.length, Math.max(2, Math.ceil(pendingText.length / 10)));
      const last = pendingText.charCodeAt(count - 1);
      if (last >= 0xd800 && last <= 0xdbff && count < pendingText.length) count++; // keep surrogate pairs intact
      const text = pendingText.slice(0, count);
      pendingText = pendingText.slice(count);
      append(text);
      if (pendingText) frame = requestAnimationFrame(tick); else settle();
    };
    const flushText = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      const text = pendingText; pendingText = "";
      if (text) append(text);
      settle();
    };
    const drainText = () => pendingText
      ? new Promise<void>(resolve => { drainWaiters.push(resolve); if (!frame) frame = requestAnimationFrame(tick); })
      : Promise.resolve();
    try {
      await adapter.sendMessage({
        conversationId,
        message,
        attachments: selectedAttachments,
        onChunk: chunk => {
          pendingText += chunk;
          if (!frame) frame = requestAnimationFrame(tick);
        },
        onReplace: text => {
          pendingText = "";
          if (frame) cancelAnimationFrame(frame);
          frame = 0;
          settle();
          updateConversationMessages(conversationId, messages => messages.map(item => item.id === assistantId ? { ...item, content: text, streaming: true } : item));
        },
      });

      await drainText();
      const completedReply = conversationsRef.current.find(conversation => conversation.id === conversationId)?.messages.find(item => item.id === assistantId)?.content || "";
      updateConversationMessages(conversationId, (messages) =>
        messages.map((item) =>
          item.id === assistantId ? { ...item, streaming: false } : item
        )
      );
      if (isTelugu && completedReply.trim()) speakResponse(completedReply);
    } catch (error) {
      flushText();
      console.error("ChatBox send failed", error);
      const detail = error instanceof Error ? error.message : t("Unable to complete the response.", "సమాధానాన్ని పూర్తి చేయలేకపోయాం.");
      const explanation = error instanceof Error && error.name === "TimeoutError"
        ? t("The response took too long. Please try again.", "సమాధానం రావడానికి ఎక్కువ సమయం పట్టింది. దయచేసి మళ్లీ ప్రయత్నించండి.")
        : /failed to fetch|network|load failed/i.test(detail)
          ? t("Could not reach the chat service. Check your connection and try again.", "చాట్ సేవను చేరుకోలేకపోయాం. మీ ఇంటర్నెట్ కనెక్షన్‌ను చూసి మళ్లీ ప్రయత్నించండి.")
          : error instanceof Error && error.name === "AbortError"
            ? t("The response was interrupted. Please try again.", "సమాధానం మధ్యలో ఆగిపోయింది. దయచేసి మళ్లీ ప్రయత్నించండి.")
            : detail;
      setSendError(explanation);
      setInput(current => current || message);
      updateConversationMessages(conversationId, (messages) =>
        messages.map((item) =>
          item.id === assistantId
            ? {
                ...item,
                streaming: false,
                content:
                  item.content ||
                  t("The response could not be completed. Your message is ready to retry below.", "సమాధానాన్ని పూర్తి చేయలేకపోయాం. మీ సందేశాన్ని కింద మళ్లీ పంపవచ్చు."),
              }
            : item
        )
      );
    } finally {
      setSending(false);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }

  useEffect(() => {
    if (!resumeMessage || resumeMessage.id === resumedId.current || sending || busy) return;
    resumedId.current = resumeMessage.id;
    void submit(resumeMessage.text, resumeMessage.replaceLast);
    // Resume once, after the OTP callback has stored the account details.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeMessage, sending, busy]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // On mobile devices, allow Enter to insert a new line so soft keyboard doesn't accidentally send
    const isMobileViewport = typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing &&
      !isMobileViewport
    ) {
      event.preventDefault();
      void submit();
    }
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const next = files.slice(0, 5).map((file) => ({
      id: makeId("file"),
      name: file.name,
      size: file.size,
      type: file.type,
      file,
    }));

    setAttachments((current) => [...current, ...next].slice(0, 5));
    event.target.value = "";
  }

  function scrollToLatest() {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el || !features.scrollToBottom) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpButton(distance > 180);
  }

  const membersLabel = members.length > 1 ? t(`${members.length} participants`, `${members.length} మంది పాల్గొంటున్నారు`) : currentUser.name;
  const isBusy = sending || busy;
  const visibleMessages = useMemo(() => {
    return filterIntroMessages(activeConversation?.messages || []);
  }, [activeConversation?.messages]);

  // Keep the newest candidate list active so another person can be connected later.
  const lastCandidateListId = [...visibleMessages].reverse().find(message =>
    message.role === "assistant" && /(?:^|\n)\s*1\.\s+.+\s[—–-]\s/m.test(message.content)
  )?.id;
  const connections = useMemo(() => {
    const links = new Map<string, string>();
    let requestedName: string | undefined;
    const listIndex = visibleMessages.findIndex(message => message.id === lastCandidateListId);
    for (const message of visibleMessages.slice(listIndex < 0 ? 0 : listIndex + 1)) {
      if (message.role === "user") {
        requestedName = message.content.match(/^I want to connect with\s+(.+?)\s*$/i)?.[1]?.trim().toLowerCase();
        continue;
      }
      if (message.role !== "assistant" || message.streaming) continue;
      const name = message.content.match(/You're (?:already )?connected with\s+(.+?)(?:\. (?=We've|We couldn't|Continue)|, and we've)/i)?.[1]?.trim().toLowerCase() || requestedName;
      const url = chatUrlFromReply(message.content);
      if (name && url) links.set(name, url);
    }
    return links;
  }, [visibleMessages, lastCandidateListId]);
  const submitRef = useRef(submit);
  submitRef.current = submit;
  const pickPerson = useMemo(() => (name: string) => void submitRef.current(`I want to connect with ${name}`), []);

  const hasUserMessages = Boolean(
    visibleMessages.some((message) => message.role === "user")
  );

  const targetJourneyName = useMemo(() => {
    if (!headerTitle || headerTitle === "OXY Journeys AI" || headerTitle === "OXY Journeys") {
      return "OXY Journeys";
    }
    return headerTitle.replace(/\s+journeys?$/i, "").trim();
  }, [headerTitle]);

  const fullWelcomeText = useMemo(() => {
    return isTelugu ? translateUiText(`Welcome to ${targetJourneyName}`) : `Welcome to ${targetJourneyName}`;
  }, [targetJourneyName, isTelugu]);

  return (
    <section
      className={`cb-root cb-${variant} cb-density-${density} cb-layout-${layoutMode}`}
      style={sx}
    >
      {features.conversationList && (
        <aside className={`cb-conversations ${showConversationList ? "open" : ""}`}>
          <div className="cb-conversations-head">
            <strong>Conversations</strong>
            <button type="button" onClick={() => setShowConversationList(false)} aria-label="Close conversations">×</button>
          </div>
          <div className="cb-conversations-list">
            {conversations.map((conversation) => (
              <button
                type="button"
                key={conversation.id}
                className={conversation.id === activeConversationId ? "active" : ""}
                onClick={() => {
                  onActiveConversationChange(conversation.id);
                  setShowConversationList(false);
                }}
              >
                <span>{conversation.title}</span>
                <small>{conversation.subtitle || `${conversation.messages.length} messages`}</small>
              </button>
            ))}
          </div>
        </aside>
      )}

      <div className="cb-main">
        {features.conversationHeader && (
          <header className="cb-header">
            <div className="cb-header-copy">
              {features.conversationList && (
                <button
                  className="cb-header-list"
                  type="button"
                  onClick={() => setShowConversationList((value) => !value)}
                  aria-label="Open conversations"
                >
                  ☰
                </button>
              )}
              <span className="cb-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
              </span>
              <div>
                <strong>{headerTitle || activeConversation?.title || "OXYJOURNEYS"}</strong>
                <span className="cb-header-subtitle">{headerSubtitle || activeConversation?.subtitle || membersLabel}</span>
              </div>
            </div>
            {headerAction}
          </header>
        )}

        <div className="cb-scroll" ref={scrollerRef} onScroll={handleScroll}>
          {!hasUserMessages ? (
            <div className="cb-hero-welcome">
              <div className="cb-hero-constellation" aria-hidden="true">
                <span className="cb-orbit cb-orbit-one" />
                <span className="cb-orbit cb-orbit-two" />
                <span className="cb-orbit-dot cb-orbit-dot-one" />
                <span className="cb-orbit-dot cb-orbit-dot-two" />
                <span className="cb-constellation-core"><svg viewBox="0 0 24 24" fill="none"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" /></svg></span>
              </div>
              <div className="cb-hero-intro">
                <h1 className="cb-hero-title">
                  <span className="cb-hero-highlight">{fullWelcomeText}</span>
                </h1>
                <p className="cb-hero-subtitle">Choose a helpful starting point, or describe what you need in your own words.</p>
              </div>

              {features.suggestions && suggestions && suggestions.length > 0 && (
                <div className="cb-hero-grid" role="group" aria-label="Suggested questions">
                  {Array.from(new Set(suggestions)).slice(0, 4).map((suggestion, index) => (
                    <button
                      type="button"
                      key={suggestion}
                      className="cb-hero-card"
                      disabled={isBusy}
                      onClick={() => {
                        const prefill = isTelugu ? translatePrefill(suggestion) : suggestion;
                        if (suggestionsAutoSubmit) {
                          void submit(prefill);
                        } else {
                          setInput(prefill);
                          inputRef.current?.focus();
                        }
                      }}
                    >
                      <span className="cb-hero-card-copy">
                        <small>{index === 0 ? "Popular starting point" : "Suggested prompt"}</small>
                        <span className="cb-hero-card-text">{isTelugu ? translatePrefill(suggestion) : suggestion}</span>
                      </span>
                      <span className="cb-hero-card-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M7 17L17 7M17 7H9M17 7V15" />
                        </svg>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="cb-messages">
              {visibleMessages.map((message) => (
                <div className={`cb-message-row ${message.role}`} key={message.id}>
                  {message.role === "assistant" && (
                    <div className={`cb-avatar${message.streaming ? " is-working" : ""}`} aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
                    </div>
                  )}
                  <article className={`cb-message ${message.role}`}>
                    {message.role === "assistant" ? (
                      <div className="cb-markdown">
                        <span className="cb-message-author">OXY AI</span>
                        {message.streaming && !message.content ? (
                          <ThinkingIndicator longer={waitingLonger} />
                        ) : (
                          <>
                            <PickPersonContext.Provider value={message.id === lastCandidateListId && !message.streaming ? { onPick: pickPerson, connections, busy: isBusy } : undefined}>
                              <Suspense fallback={<div style={{ whiteSpace: "pre-wrap" }}>{withoutRepeatedChatLink(message.content, connections.values())}</div>}>
                              <MessageMarkdown components={peopleMarkdownComponents}>
                                {withoutRepeatedChatLink(message.content, connections.values())}
                              </MessageMarkdown>
                              </Suspense>
                            </PickPersonContext.Provider>
                            {!message.streaming && message.content && (
                              <div className="cb-message-actions">
                                <button type="button" className="cb-copy-button cb-speak-button" onClick={() => speakResponse(message.content)} title={t("Read response aloud", "సమాధానాన్ని వాయిస్‌లో వినండి")} aria-label={t("Read response aloud", "సమాధానాన్ని వాయిస్‌లో వినండి")}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
                                  <span>{t("Listen", "వినండి")}</span>
                                </button>
                                <button
                                  type="button"
                                  className="cb-copy-button"
                                  onClick={() => handleCopyMessage(message.id, message.content)}
                                  title={t("Copy response", "సమాధానాన్ని కాపీ చేయండి")}
                                  aria-label={t("Copy response", "సమాధానాన్ని కాపీ చేయండి")}
                                >
                                  {copiedMessageId === message.id ? (
                                    <>
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                      <span>{t("Copied", "కాపీ అయింది")}</span>
                                    </>
                                  ) : (
                                    <>
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                                      <span>{t("Copy", "కాపీ")}</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className={`cb-copy-button cb-like-button ${likedMessageIds[message.id] ? "is-liked" : ""}`}
                                  onClick={() => toggleLikeMessage(message.id)}
                                  title={likedMessageIds[message.id] ? t("Marked helpful", "ఉపయోగకరంగా గుర్తించారు") : t("Helpful response", "ఉపయోగకరమైన సమాధానం")}
                                  aria-label={t("Mark response as helpful", "సమాధానాన్ని ఉపయోగకరంగా గుర్తించండి")}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill={likedMessageIds[message.id] ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M7 10v12M15 10.5a3 3 0 0 0-3-3l-2 1v-3.5a2.5 2.5 0 0 0-5 0V11l-3 3v8h14.5a2.5 2.5 0 0 0 2.5-2.5V13a2.5 2.5 0 0 0-2.5-2.5h-1.5z" />
                                  </svg>
                                  <span>{likedMessageIds[message.id] ? t("Helpful ✓", "ఉపయోగకరం ✓") : t("Helpful", "ఉపయోగకరం")}</span>
                                </button>
                              </div>
                            )}
                          </>
                        )}
                        {message.streaming && message.content && <span className="cb-stream-caret" aria-hidden="true" />}
                      </div>
                    ) : (
                      <>
                        <p>{message.content}</p>
                        {!!message.attachments?.length && (
                          <div className="cb-message-files">
                            {message.attachments.map((file) => (
                              <span key={file.id}>{file.name}</span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </article>
                </div>
              ))}
            </div>
          )}

          {features.scrollToBottom && showJumpButton && (
            <button className="cb-jump" type="button" onClick={scrollToLatest}>
              ↓ {t("Latest", "తాజాది")}
            </button>
          )}
        </div>

        <div className="cb-composer-shell">
          {sendError && <div className="cb-send-error" role="alert"><span>{sendError}</span><button type="button" onClick={() => { setSendError(""); inputRef.current?.focus(); }} aria-label="Dismiss response error">×</button></div>}
          {!!attachments.length && (
            <div className="cb-attachment-chips">
              {attachments.map((file) => (
                <span key={file.id}>
                  <b>{file.name}</b>
                  <small>{fileSize(file.size)}</small>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setAttachments((current) => current.filter((item) => item.id !== file.id))}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {(listening || voiceError) && (
            <div className={`cb-voice-status${voiceError && !listening ? " is-error" : ""}`} role="status" aria-live="polite">
              {listening ? (
                <>
                  <span className="cb-voice-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
                  <span>{t("Listening… speak now. Tap the mic to stop, then edit if needed.", "వింటున్నాను… ఇప్పుడు మాట్లాడండి. ఆపడానికి మైక్ నొక్కండి; అవసరమైతే తర్వాత సవరించండి.")}</span>
                </>
              ) : (
                <span>{voiceError}</span>
              )}
            </div>
          )}

          <form className={`cb-composer${listening ? " is-listening" : ""}`} onSubmit={handleSubmit}>
            {features.attachments && (
              <>
                <input
                  ref={fileInputRef}
                  className="cb-file-input"
                  type="file"
                  multiple
                  onChange={handleFiles}
                  accept="image/*,.pdf,.doc,.docx,.txt,.csv"
                />
                <button
                  type="button"
                  className="cb-attach"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach files"
                  title="Attach files"
                >
                  +
                </button>
              </>
            )}

            <span className="cb-composer-spark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none"><path d="m12 4 2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2L12 4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
            </span>

            <textarea
              ref={inputRef}
              rows={1}
              maxLength={4000}
              value={input}
              disabled={isBusy}
              placeholder={visiblePlaceholder}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
            />

            {SpeechRecognitionCtor && (
              <button
                type="button"
                className={`cb-mic${listening ? " is-listening" : ""}`}
                onClick={toggleVoice}
                disabled={isBusy}
                aria-label={listening ? t("Stop voice input", "వాయిస్ ఇన్‌పుట్ ఆపండి") : t("Start voice input", "వాయిస్ ఇన్‌పుట్ ప్రారంభించండి")}
                aria-pressed={listening}
                title={listening ? t("Stop recording", "రికార్డింగ్ ఆపండి") : t("Speak your message", "మీ సందేశాన్ని మాట్లాడండి")}
              >
                {listening ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" /></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                )}
              </button>
            )}

            <button className="cb-send" type="submit" disabled={!input.trim() || isBusy} aria-label="Send message">
              {isBusy ? (
                <span className="cb-spinner" />
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              )}
            </button>
          </form>

          {features.helperText && (
            <div className="cb-helper">
              <span>{helperText}</span>
              <span>Enter to send · Shift + Enter for new line</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
