import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DragEvent, type FormEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowUp, Check, House, ImagePlus, Images, Menu, Mic, PanelLeftClose, PanelLeftOpen, Search, SquarePen, X } from "lucide-react";
import { ApiError, getJourneyIdentity, getUserSessions, getGoldSessionHistory, type UserSessionSummary, getVibeCodeHistory, historyToChatMessages, sendGoldStoryMessage, STREAM_API_ROOT } from "../services/vibeCodeApi";
import { LOGO } from "../data/journeyData";
import GoldScene from "./GoldScene";
import GoldStoryImage from "./GoldStoryImage";
import JourneyLoginModal from "./JourneyLoginModal";
import { displayGoldStory, summarizeGoldStory } from "../services/goldStorySummary";
import "./GoldPosts.css";
import GoldHeader from "./GoldHeader";
import { translatePrefill, useLanguage } from "../i18n/LanguageContext";

type Post = { id: string; userId: string; title: string; body: string; photo: string; sessionId?: string; chatHistory?: string; createdAt: string | number[] };

// ---------- Voice input (browser speech recognition, no backend) ----------
const SpeechRecognitionCtor = typeof window === "undefined"
  ? null
  : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

type VoiceLanguage = "te-IN" | "en-IN";
type VoiceError = "denied" | "no-mic" | "network" | "language" | "no-speech" | "failed";
type Take = {
  engine: any;
  done: string; // text from earlier recognition sessions
  current: string; // text from the running session, including words not yet final
  stopping: boolean;
  networkFailures: number;
  restart?: number;
  fallback?: number;
  limit?: number;
};

const VOICE_MESSAGES: Record<VoiceError, [string, string]> = {
  denied: ["Allow microphone access in your browser settings, then try again.", "బ్రౌజర్ సెట్టింగ్స్‌లో మైక్రోఫోన్ అనుమతి ఇచ్చి, మళ్లీ ప్రయత్నించండి."],
  "no-mic": ["No microphone was found.", "మైక్రోఫోన్ కనబడలేదు."],
  network: ["Voice input needs a stable internet connection. Please try again.", "వాయిస్ ఇన్‌పుట్‌కు స్థిరమైన ఇంటర్నెట్ అవసరం. మళ్లీ ప్రయత్నించండి."],
  language: ["This browser does not support voice input in this language.", "ఈ బ్రౌజర్ ఈ భాషలో వాయిస్ ఇన్‌పుట్‌కు మద్దతు ఇవ్వదు."],
  "no-speech": ["We couldn't hear any words. Move closer to the mic and try again.", "మాటలు వినబడలేదు. మైక్‌కు దగ్గరగా మాట్లాడి, మళ్లీ ప్రయత్నించండి."],
  failed: ["Voice input could not start. Please try again.", "మైక్రోఫోన్‌ను ఉపయోగించలేకపోయాం. మళ్లీ ప్రయత్నించండి."],
};
const joinWords = (...parts: string[]) => parts.map(part => part.trim()).filter(Boolean).join(" ");

function useVoiceInput(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<VoiceError | null>(null);
  const takeRef = useRef<Take | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  const finish = useCallback((take: Take, keep: boolean) => {
    if (takeRef.current !== take) return;
    takeRef.current = null;
    window.clearTimeout(take.restart);
    window.clearTimeout(take.fallback);
    window.clearTimeout(take.limit);
    const engine = take.engine;
    if (engine) {
      engine.onresult = engine.onerror = engine.onend = null;
      try { engine.abort(); } catch { /* already stopped */ }
    }
    setListening(false);
    setTranscript("");
    if (!keep) return;
    const text = joinWords(take.done, take.current);
    if (text) onTextRef.current(text);
    else setError(previous => previous ?? "no-speech");
  }, []);

  const cancel = useCallback(() => {
    if (takeRef.current) finish(takeRef.current, false);
    setError(null);
  }, [finish]);

  const confirm = useCallback(() => {
    const take = takeRef.current;
    if (!take || take.stopping) return;
    take.stopping = true;
    if (!take.engine) { finish(take, true); return; }
    // stop() lets the browser deliver the last words before onend.
    try { take.engine.stop(); } catch { finish(take, true); return; }
    take.fallback = window.setTimeout(() => finish(take, true), 2000);
  }, [finish]);

  const start = useCallback((language: VoiceLanguage) => {
    if (!SpeechRecognitionCtor) return;
    cancel();
    const take: Take = { engine: null, done: "", current: "", stopping: false, networkFailures: 0 };
    takeRef.current = take;
    setListening(true);

    // Browsers end a session after silence or noise, so a new one is opened until the user finishes.
    const listen = () => {
      const engine = new SpeechRecognitionCtor();
      take.engine = engine;
      engine.lang = language;
      engine.continuous = true;
      engine.interimResults = true;
      engine.maxAlternatives = 1;
      engine.onresult = (event: any) => {
        const finals: string[] = [];
        let interim = "";
        // Rebuild from the full result list so that no phrase is added twice.
        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          const text = (result[0]?.transcript || "").trim();
          if (!text) continue;
          if (!result.isFinal) { interim = joinWords(interim, text); continue; }
          // Android Chrome can repeat a phrase as a longer "final" result.
          const last = finals[finals.length - 1];
          if (last && /Android/i.test(navigator.userAgent) && text.startsWith(last)) finals[finals.length - 1] = text;
          else finals.push(text);
        }
        take.current = joinWords(...finals, interim);
        take.networkFailures = 0;
        setTranscript(joinWords(take.done, take.current));
      };
      engine.onerror = (event: any) => {
        const code = event?.error;
        if (code === "no-speech" || code === "aborted") return; // onend restarts
        if (code === "network" && ++take.networkFailures < 3) return;
        setError(code === "not-allowed" || code === "service-not-allowed" ? "denied"
          : code === "audio-capture" ? "no-mic"
          : code === "network" ? "network"
          : code === "language-not-supported" ? "language" : "failed");
        take.stopping = true;
      };
      engine.onend = () => {
        // Keep words that were still interim when the session ended.
        take.done = joinWords(take.done, take.current);
        take.current = "";
        take.engine = null;
        if (take.stopping) finish(take, true);
        else take.restart = window.setTimeout(listen, 150);
      };
      try { engine.start(); } catch { setError("failed"); finish(take, true); }
    };

    listen();
    if (takeRef.current === take) take.limit = window.setTimeout(confirm, 180_000);
  }, [cancel, confirm, finish]);

  useEffect(() => cancel, [cancel]);

  return { listening, transcript, error, start, cancel, confirm };
}

function VoiceBar({ voice, isTelugu }: { voice: ReturnType<typeof useVoiceInput>; isTelugu: boolean }) {
  const { cancel } = voice;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") cancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancel]);

  return <div className="ga-voice-bar">
    <button type="button" className="ga-voice" onClick={cancel} aria-label={isTelugu ? "రద్దు చేయండి" : "Cancel voice input"}><X size={19} /></button>
    <span className="ga-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
    <p className="ga-voice-text" ref={node => { if (node) node.scrollTop = node.scrollHeight; }} aria-live="polite">
      {voice.transcript || (isTelugu ? "వింటున్నాం… మాట్లాడండి" : "Listening… speak now")}
    </p>
    <button type="button" className="ga-send" onClick={voice.confirm} aria-label={isTelugu ? "పూర్తయింది" : "Done speaking"}><Check size={20} /></button>
  </div>;
}

const QUESTIONS = [
  { ask: "Which piece of gold is your story about, and who gave it to you?", starters: ["My mother's bangles, given to me ", "My wedding chain, from ", "My first earrings, a gift from "] },
  { ask: "How did this gold help you?", starters: ["When money was tight, ", "It paid for ", "On the day of my wedding, "] },
  { ask: "How did you feel at that moment?", starters: ["Even now, when I see it, ", "I felt ", "What it taught me is "] },
  { ask: "What happened next?", starters: ["I remember ", "The person who helped was ", "Looking back, "] },
];
function photoInvitation(answers: string[], isTelugu = false): string {
  const story = answers.join(" ");
  if (/\b(my|our) daughter\b/i.test(story)) {
    if (isTelugu) return "ఈ కథలో మీరు, మీ కుమార్తె కలిసి అనుభవించిన భావాలను చూపించే ఫోటోను అప్‌లోడ్ చేయండి—ఆనందం, గర్వం, ఉపశమనం లేదా ఆప్యాయతతో కూడిన క్షణం.";
    return "Please upload a photo that captures the feelings you and your daughter shared in this story—a moment of joy, pride, relief, or togetherness.";
  }
  if (isTelugu) return "మీ కథలోని భావోద్వేగాలను లేదా అర్థవంతమైన క్షణాన్ని చూపించే ఫోటోను అప్‌లోడ్ చేయండి. ఉదాహరణకు, మీకు ఇష్టమైన వ్యక్తితో గడిపిన సమయం, ఒక వేడుక లేదా ఉపశమనం కలిగిన క్షణం.";
  return "Please upload a photo that captures the emotions or meaningful moment in your story, such as time with a loved one, a celebration, or a moment of relief.";
}
// The first question is always fixed. Follow-ups come from the AI, with QUESTIONS as the fallback.
async function nextQuestion(topic: string, turns: { question: string; answer: string }[], sessionId: string, onSession: (id: string) => void): Promise<string> {
  const latest = turns.at(-1)?.answer || topic;
  const history = turns.map(turn => `${turn.question}\n${turn.answer}`).join("\n\n");
  const reply = await sendGoldStoryMessage(latest, history, turns.length + 1, sessionId, onSession);
  return reply || QUESTIONS[turns.length]?.ask || "Please tell me more about that moment.";
}
const formatDate = (value: string | number[], isTelugu = false) => {
  const date = Array.isArray(value)
    ? new Date(value[0], value[1] - 1, value[2])
    : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(isTelugu ? "te-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// 3D tilt: writes the pointer position into CSS variables, so React does not re-render.
function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const box = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
  event.currentTarget.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
  event.currentTarget.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
  event.currentTarget.style.setProperty("--mx", `${x * 100}%`);
  event.currentTarget.style.setProperty("--my", `${y * 100}%`);
}
function untilt(event: PointerEvent<HTMLElement>) {
  ["--rx", "--ry", "--mx", "--my"].forEach(name => event.currentTarget.style.removeProperty(name));
}
const tiltable = { onPointerMove: tilt, onPointerLeave: untilt };
// Browser storage can be blocked, so both helpers swallow the error.
function readSetting(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function saveSetting(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked */ }
}

const postRoot = `${STREAM_API_ROOT}/ai-service/vibe-code/gold-posts`;
async function loadPosts(): Promise<Post[]> {
  const response = await fetch(postRoot, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load posts (${response.status})`);
  const data = await response.json() as Array<Omit<Post, "id"> & { id: number }>;
  return data.map(post => ({ ...post, id: String(post.id) }));
}
// Shrink the photo before upload to reduce transfer size.
async function compressPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = reject; img.src = url; });
    const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function GoldPosts() {
  const { isTelugu, t } = useLanguage();
  const params = new URLSearchParams(location.search);
  const [restored] = useState(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem("goldStoryDraft") || "null");
      if (draft?.owner !== (localStorage.getItem("userId") || "guest") || typeof draft.sessionId !== "string" || !Array.isArray(draft.answers) || !Array.isArray(draft.questions)) return null;
      // Legacy drafts are validated below; drafts from another backend keep their text only.
      if (draft.backend && draft.backend !== STREAM_API_ROOT) return { ...draft, sessionId: "" };
      return draft;
    } catch { return null; }
  });
  const [goldSessions, setGoldSessions] = useState<UserSessionSummary[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [view, setView] = useState(params.has("new") ? "chat" : "posts"); // "chat", "posts" or a post id
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => readSetting("goldSidebarCollapsed") === "1");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const feedRef = useRef<HTMLDivElement>(null);

  const [topic, setTopic] = useState(() => (restored?.topic || params.get("title") || "").slice(0, 120));
  const [answers, setAnswers] = useState<string[]>(restored?.answers || []);
  const [answer, setAnswer] = useState(restored?.answer || "");
  const [title, setTitle] = useState(restored?.title || topic);
  const [body, setBody] = useState(restored?.body || "");
  const [photo, setPhoto] = useState(restored?.photo || "");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<string[]>(restored?.questions || [QUESTIONS[0].ask]);
  const [thinking, setThinking] = useState(false);
  const [readyToPost, setReadyToPost] = useState(Boolean(restored?.readyToPost));
  const [posted, setPosted] = useState(false);
  const [signedIn, setSignedIn] = useState(() => Boolean(localStorage.getItem("userId")));
  const [loginOpen, setLoginOpen] = useState(false);
  const storySessionId = useRef(restored?.sessionId?.startsWith("OXYJOURNEY-") ? restored.sessionId : ""); const session = useRef(0); // ignores replies that arrive after "Start over"
  const [chatGeneration, setChatGeneration] = useState(0);
  const initializingSession = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>(isTelugu ? "te-IN" : "en-IN");
  useEffect(() => { setVoiceLang(isTelugu ? "te-IN" : "en-IN"); }, [isTelugu]);
  // The transcript is added to the composer so the user can correct it before sending.
  const voice = useVoiceInput(text => {
    setAnswer((previous: string) => [previous.trim(), text].filter(Boolean).join(" ").slice(0, 1500));
    requestAnimationFrame(() => inputRef.current?.focus());
  });
  // Never carry a recording over to another chat or screen.
  useEffect(() => { voice.cancel(); }, [view, chatGeneration, readyToPost, voice.cancel]);

  function startVoice() {
    if (!signedIn || !localStorage.getItem("userId")) { setLoginOpen(true); return; }
    voice.start(voiceLang);
  }
  useEffect(() => {
    if (!signedIn || !localStorage.getItem("userId") || view !== "chat" || storySessionId.current || initializingSession.current) return;
    initializingSession.current = true;
    const current = session.current;
    setThinking(true);
    void sendGoldStoryMessage("", topic || "Gold story", 1, "", id => {
      if (current === session.current) storySessionId.current = id;
    }).then(reply => {
      if (current === session.current && reply && !answers.length) setQuestions([reply]);
    }).catch(() => {
      if (current === session.current) setError("Could not start the gold story session. Please try again.");
    }).finally(() => {
      initializingSession.current = false;
      if (current === session.current) setThinking(false);
    });
  }, [view, posted, answers.length, chatGeneration, signedIn]);
  const latestRef = useRef<HTMLDivElement>(null);
  const [savingChat, setSavingChat] = useState(false);
  const [chatSaveError, setChatSaveError] = useState("");
  const discardDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let cancelled = false;
    setPostsLoading(true); setPostsError("");
    void loadPosts().then(items => { if (!cancelled) setPosts(items); }).catch(() => {
      if (!cancelled) setPostsError("Could not load posts. Please try again.");
    }).finally(() => { if (!cancelled) setPostsLoading(false); });
    return () => { cancelled = true; };
  }, [signedIn, historyRefresh]);

  useEffect(() => {
    const handleAccountChange = (event: StorageEvent) => {
      if (event.key === "userId" || event.key === null) {
        sessionStorage.removeItem("goldStoryDraft");
        sessionStorage.removeItem("vibeCodeSessionId");
        sessionStorage.removeItem("vibeCodeChatContext");
        window.location.reload();
      }
    };
    window.addEventListener("storage", handleAccountChange);
    return () => window.removeEventListener("storage", handleAccountChange);
  }, []);

  useEffect(() => {
    if (posted) { sessionStorage.removeItem("goldStoryDraft"); return; }
    if (view !== "chat" && !answers.length && !answer) return;
    try {
      sessionStorage.setItem("goldStoryDraft", JSON.stringify({ backend: STREAM_API_ROOT, owner: localStorage.getItem("userId") || "guest", sessionId: storySessionId.current, topic, answers, answer, title, body, photo, questions, readyToPost }));
    } catch { setError("Your draft could not be saved in this browser. Keep this page open until you post."); }
  }, [topic, answers, answer, title, body, photo, questions, readyToPost, view, posted, thinking, chatGeneration]);

  useEffect(() => {
    if (!storySessionId.current) return;
    let cancelled = false;
    const generation = session.current;
    setThinking(true);
    void (localStorage.getItem("userId") ? getGoldSessionHistory(localStorage.getItem("userId")!, restored.sessionId) : getVibeCodeHistory(restored.sessionId)).then(history => {
      if (cancelled || generation !== session.current) return;
      const messages = historyToChatMessages(history);
      const serverAnswers = messages.filter(message => message.role === "user").map(message => message.content);
      if (!serverAnswers.length) return;
      setAnswers(serverAnswers);
      const serverQuestions = messages.filter(message => message.role === "assistant").map(message => message.content);
      setQuestions(serverQuestions.length ? serverQuestions : [QUESTIONS[0].ask]);
      if (serverAnswers.length >= 4) {
        setReadyToPost(true);
        setBody(previous => previous || summarizeGoldStory(serverAnswers));
        setQuestions(previous => [...previous.slice(0, 4), photoInvitation(serverAnswers)]);
      }
      const last = messages.at(-1);
      if (last?.role === "assistant" && serverAnswers.length < 4) {
        setQuestions(previous => [...previous.slice(0, serverAnswers.length), last.content]);
      }
    }).catch(cause => {
      if (cancelled || generation !== session.current) return;
      if (cause instanceof ApiError && cause.status === 404) {
        storySessionId.current = "";
        setChatGeneration(value => value + 1);
        setError("Your previous chat is unavailable on this server. Your draft is still here; a new chat will be started.");
      } else {
        setError("Could not restore your chat. Your draft is still here. Please check your connection and retry.");
      }
    }).finally(() => {
      if (!cancelled && generation === session.current) setThinking(false);
    });
    return () => { cancelled = true; };
  }, [restored]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  }, [answer, view, readyToPost, voice.listening]);
  const step = answers.length;
  const interviewing = !readyToPost;
  const fresh = step === 0;
  const hasDraft = step > 0;
  const selected = posts.find(post => post.id === view);
  const userName = localStorage.getItem("userName") || "";

  useEffect(() => {
    if (step === 0 || thinking) return;
    latestRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    inputRef.current?.focus({ preventScroll: true });
  }, [step, thinking, photo, view]);

  const matches = posts.filter(post => `${post.title} ${post.body}`.toLowerCase().includes(query.trim().toLowerCase()));
  const personalPosts = signedIn ? posts.filter(post => String(post.userId) === localStorage.getItem("userId")) : [];
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visiblePosts = matches.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  function changePage(next: number) {
    setPage(next);
    feedRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }


  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    saveSetting("goldSidebarCollapsed", next ? "1" : "0");
  }

  async function restoreGoldSession(id: string) {
    const userId = localStorage.getItem("userId");
    if (!userId) return;
    const current = ++session.current;
    setThinking(true); setError("");
    try {
      const messages = historyToChatMessages(await getGoldSessionHistory(userId, id));
      if (current !== session.current) return;
      const savedAnswers = messages.filter(message => message.role === "user").map(message => message.content);
      const savedQuestions = messages.filter(message => message.role === "assistant").map(message => message.content);
      storySessionId.current = id;
      setAnswers(savedAnswers); setQuestions(savedQuestions.length ? savedQuestions : [QUESTIONS[0].ask]);
      setAnswer(""); setPhoto(""); setTitle(""); setTopic(""); setBody(summarizeGoldStory(savedAnswers));
      setReadyToPost(savedAnswers.length >= 4); setPosted(false); open("chat");
    } catch { setError("Could not restore this gold story. Please try again."); }
    finally { if (current === session.current) setThinking(false); }
  }

  useEffect(() => {
    const userId = localStorage.getItem("userId");
    if (!userId) { setGoldSessions([]); setHistoryLoading(false); setHistoryError(""); return; }
    let cancelled = false;
    setHistoryLoading(true); setHistoryError("");
    void getUserSessions(userId).then(items => {
      if (!cancelled) setGoldSessions(items.filter(item => item.sessionId.endsWith("-gold")));
    }).catch(() => {
      if (!cancelled) setHistoryError("Could not load saved chats.");
    }).finally(() => { if (!cancelled) setHistoryLoading(false); });
    return () => { cancelled = true; };
  }, [signedIn, thinking, historyRefresh]);

  async function saveCurrentChat() {
    const userId = localStorage.getItem("userId");
    const id = storySessionId.current;
    if (!userId || !id) throw new Error("Your chat session is not ready. Please try again before leaving this page.");
    const response = await fetch(`${STREAM_API_ROOT}/ai-service/vibe-code/user/${encodeURIComponent(userId)}/gold-history/${encodeURIComponent(id)}?save=true`, { method: "POST" });
    if (!response.ok) throw new Error(`Your photo is ready, but the chat could not be saved (${response.status}). Try posting again to retry saving.`);
    try {
      const items = await getUserSessions(userId);
      if (localStorage.getItem("userId") === userId) setGoldSessions(items.filter(item => item.sessionId.endsWith("-gold")));
    } catch {
      throw new Error("Your chat was saved, but the sidebar could not refresh. Refresh the page to see it.");
    }
  }

  async function finishChat(saveChat: boolean) {
    if (thinking || savingChat) return;
    const userId = localStorage.getItem("userId");
    if (saveChat && !userId) { setChatSaveError("Sign in to save this chat to your account."); discardDialogRef.current?.close(); setLoginOpen(true); return; }
    setSavingChat(true); setChatSaveError("");
    try {
      if (saveChat && answer.trim()) {
        await nextQuestion(topic, [...answers, answer.trim()].map((text, i) => ({ question: questions[i] || "", answer: text })), storySessionId.current, id => { storySessionId.current = id; });
        setAnswers(previous => [...previous, answer.trim()]); setAnswer("");
      }
      if (userId && storySessionId.current) {
        const response = await fetch(`${STREAM_API_ROOT}/ai-service/vibe-code/user/${encodeURIComponent(userId)}/gold-history/${encodeURIComponent(storySessionId.current)}?save=${saveChat}`, { method: "POST" });
        if (!response.ok) throw new Error(response.status === 404 ? "The chat save/discard endpoint is unavailable. Please restart the updated backend and try again. Your current chat is still here." : `Could not update this chat (${response.status}). Your current chat is still here.`);
        const items = await getUserSessions(userId);
        setGoldSessions(items.filter(item => item.sessionId.endsWith("-gold")));
      } else if (saveChat) throw new Error("The chat session is not ready yet. Please try again.");
      startFresh();
    } catch (cause) { setChatSaveError(cause instanceof Error ? cause.message : "Could not save chat."); }
    finally { setSavingChat(false); }
  }

  function start() {
    if (loading) return;
    if (!signedIn || !localStorage.getItem("userId")) { open("chat"); setLoginOpen(true); return; }
    if (hasDraft || answer.trim() || title.trim() || body.trim() || photo) {
      discardDialogRef.current?.showModal();
      return;
    }
    startFresh();
  }

  function startFresh() {
    discardDialogRef.current?.close();
    setChatGeneration(value => value + 1);
    session.current += 1;
    setQuestions([QUESTIONS[0].ask]); setThinking(false); setReadyToPost(false); setPosted(false);
    setAnswers([]); setAnswer(""); setTopic(""); setTitle(""); setBody(""); setPhoto(""); setError("");
    storySessionId.current = ""; setView("chat"); setMenuOpen(false);
    history.replaceState({}, "", "/post?new=1");
  }

  function open(next: string) {
    setView(next); setMenuOpen(false); setPosted(false);
    history.replaceState({}, "", next === "chat" ? "/post?new=1" : "/post");
  }

  async function sendAnswer(event?: FormEvent) {
    event?.preventDefault();
    if (!signedIn || !localStorage.getItem("userId")) { setLoginOpen(true); return; }
    if (!answer.trim() || thinking) return;
    setError("");
    const next = [...answers, answer.trim()];
    setAnswers(next);
    setAnswer("");
    if (next.length >= 4) {
      // Persist the final answer through the same stream session as earlier turns.
      const current = session.current;
      setThinking(true);
      try { await nextQuestion(topic, next.map((text, i) => ({ question: questions[i], answer: text })), storySessionId.current, id => { if (current === session.current) storySessionId.current = id; }); }
      catch { if (current === session.current) setError("Your answer is saved on this device, but could not sync to the server."); }
      if (current !== session.current) return;
      setThinking(false);
      setQuestions(previous => [...previous.slice(0, 4), photoInvitation(next)]);
      setBody(summarizeGoldStory(next)); setReadyToPost(true);
      if (!signedIn) setLoginOpen(true);
      return;
    }
    const current = session.current;
    setThinking(true);
    let question = QUESTIONS[next.length]?.ask || "Please tell me more about that moment.";
    try { question = await nextQuestion(topic, next.map((text, i) => ({ question: questions[i], answer: text })), storySessionId.current, id => { if (current === session.current) storySessionId.current = id; }); }
    catch (cause) { console.warn("Using the fixed question instead", cause); }
    if (current !== session.current) return;
    setQuestions(previous => [...previous, question]);
    setThinking(false);
  }

  function useStarter(text: string) {
    if (!signedIn) setLoginOpen(true);
    const value = isTelugu ? translatePrefill(text.trim()) : text;
    setAnswer(value);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(value.length, value.length);
    });
  }

  async function choosePhoto(file?: File) {
    if (!signedIn || !localStorage.getItem("userId")) { setLoginOpen(true); return; }
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError("Choose a JPG, PNG or WebP photo under 10 MB.");
      return;
    }
    setLoading(true);
    try {
      let compressed: string;
      try { compressed = await compressPhoto(file); }
      catch { throw new Error("This photo could not be opened. Please choose another."); }
      setPhoto(compressed);
      await saveCurrentChat();
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save the chat. Please try again."); }
    finally { setLoading(false); }
  }

  function dropPhoto(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void choosePhoto(event.dataTransfer.files[0]);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const userId = localStorage.getItem("userId");
    if (!signedIn || !userId) { setSignedIn(false); setLoginOpen(true); return; }
    if (!title.trim() || !body.trim() || !photo) { setError("Add a title, your story, and a photo before posting."); return; }
    if (body.length > 5000) { setError("Shorten your story to 5,000 characters before posting."); return; }
    setLoading(true); setError("");
    try {
      await saveCurrentChat();
      const image = await fetch(photo).then(response => response.blob());
      const form = new FormData(); form.set("userId", userId); form.set("sessionId", storySessionId.current); form.set("chatHistory", answers.map((answer, i) => `${questions[i]}\n${answer}`).join("\n\n"));
      form.set("title", title.trim()); form.set("body", body.trim()); form.set("photo", image, "gold-story.jpg");
      const response = await fetch(postRoot, { method: "POST", body: form });
      if (!response.ok) throw new Error(`Upload failed (${response.status})`);
      setView("posts"); setPosted(true); setError("");
      try { setPosts(await loadPosts()); } catch { setError("Your story was posted, but the list could not refresh. Reload Posts to see it."); }
      session.current += 1;
      setAnswers([]); setAnswer(""); setTopic(""); setTitle(""); setBody(""); setPhoto(""); setQuestions([QUESTIONS[0].ask]); setReadyToPost(false);
      history.replaceState({}, "", "/post");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not post your story. Your draft is still here."); }
    finally { setLoading(false); }
  }
  const composer = <form className="ga-composer" onSubmit={sendAnswer}>
    {voice.listening ? <VoiceBar voice={voice} isTelugu={voiceLang === "te-IN"} /> : <>
      <textarea ref={inputRef} aria-label="Your answer" placeholder={fresh ? "Tell me about your gold…" : "Write your answer"} value={answer} maxLength={1500} rows={1}
        onChange={e => { setAnswer(e.target.value); if (e.target.value.trim() && !signedIn) setLoginOpen(true); }}
        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) void sendAnswer(e); }} />
      {SpeechRecognitionCtor && <>
        <button type="button" className="ga-voice ga-voice-lang" onClick={() => setVoiceLang(value => value === "te-IN" ? "en-IN" : "te-IN")} aria-label={voiceLang === "te-IN" ? "Voice language: Telugu. Switch to English" : "Voice language: English. Switch to Telugu"} title="Voice language">{voiceLang === "te-IN" ? "తె" : "EN"}</button>
        <button type="button" className="ga-voice" onClick={startVoice} aria-label="Start voice input" title="Speak your answer"><Mic size={19} /></button>
      </>}
      <button type="submit" className="ga-send" disabled={!answer.trim() || thinking} aria-label="Send answer"><ArrowUp size={20} /></button>
    </>}
  </form>;

  const starters = !thinking && interviewing && QUESTIONS[step] && questions[step] === QUESTIONS[step].ask && <div className="ga-ideas">
    {QUESTIONS[step].starters.map(text => <button {...tiltable} type="button" key={text} onClick={() => useStarter(text)}>{text.trim().replace(/,$/, "")}…</button>)}
  </div>;

  return <div className={`ga${view !== "chat" ? " ga-feed" : collapsed ? " is-rail" : ""}`}>
    {view === "chat" && menuOpen && <button type="button" className="ga-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    {view === "chat" && <aside className={`ga-side${menuOpen ? " is-open" : ""}`}>
      <div className="ga-brand">
        <a className="ga-logo" href="/"><img src={LOGO} alt="OXYJOURNEYS" /></a>
      </div>
      <button type="button" className="ga-new" onClick={() => start()} title="New story"><SquarePen size={18} aria-hidden="true" /><span>New story</span></button>
      <button type="button" className={`ga-item${view === "posts" ? " is-active" : ""}`} onClick={() => open("posts")} title="Community posts"><Images size={18} aria-hidden="true" /><span>Community posts</span><b>{postsLoading || postsError ? "—" : posts.length}</b></button>

      {hasDraft && <button type="button" className={`ga-item ga-draft-link${view === "chat" ? " is-active" : ""}`} onClick={() => open("chat")} title="Open draft"><SquarePen size={18} aria-hidden="true" /><span>{title || answers[0]}</span><em>Draft</em></button>}

      <div className="ga-history">
        {signedIn ? <>
          <section aria-label="My posts">
            <h2>My posts <b aria-label="Published post count">{postsLoading || postsError ? "—" : personalPosts.length}</b></h2>
            {postsLoading ? <p className="ga-hint" role="status">Loading your posts…</p> : postsError ? <p className="ga-hint" role="alert">{postsError} <button type="button" onClick={() => setHistoryRefresh(value => value + 1)}>Retry</button></p> : personalPosts.length ? personalPosts.map(post => (
              <button type="button" className="ga-item ga-past" key={post.id} title={`View your post: ${post.title}`} aria-label={`View your post: ${post.title}`} onClick={() => open(post.id)}>
                <Images size={18} aria-hidden="true" /><span>{post.title}<small>{formatDate(post.createdAt)}</small></span>
              </button>
            )) : <p className="ga-hint">You haven’t posted a story yet.</p>}
          </section>

        </> : <button type="button" className="ga-item" title="Sign in to see your history" onClick={() => setLoginOpen(true)}><Images size={18} aria-hidden="true" /><span>Sign in to see your history</span></button>}
      </div>
      <div className="ga-foot">
        <a className="ga-item" href="/" title="Back to home"><House size={18} aria-hidden="true" /><span>Back to home</span></a>
        {userName && <p className="ga-user-chip" title={userName}><i aria-hidden="true">{userName.charAt(0).toUpperCase()}</i><span>{userName}</span></p>}
      </div>
    </aside>}

    <main className="ga-main">
      {view !== "chat" ? <div className="gold-page ga-shared-header"><GoldHeader view="posts" signedIn={signedIn} onHome={() => location.assign("/")} onStories={() => location.assign("/?view=stories")} onJourneys={() => location.assign("/oxy-journey")} onLogin={() => setLoginOpen(true)} /></div> : <header className="ga-top">
        {view === "chat" ? <><button type="button" className="ga-collapse" onClick={toggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed}>
          {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
        <button type="button" className="ga-menu" aria-label="Open menu" onClick={() => setMenuOpen(true)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button></> : <a className="ga-home-link" href="/"><ArrowLeft size={18} aria-hidden="true" /><span>Back to home</span></a>}
        <span>{view === "chat" ? (fresh ? "New story" : title || "Your gold story") : view === "posts" ? "Posts" : selected?.title}</span>
      </header>}

      {(view === "chat" || (view === "posts" && posts.length === 0)) && <GoldScene />}

      {view === "chat" ? <div className="ga-studio">
        <section className="ga-write">
          {interviewing && !fresh && <ol className="ga-said" ref={node => { if (node) node.scrollTop = node.scrollHeight; }} aria-label="Your answers so far">
            {answers.map((text, i) => <li key={i}><small>{questions[i]}</small><p>{text}</p></li>)}
          </ol>}
          <div className="ga-question" key={`${step}-${thinking}-${readyToPost}`} ref={latestRef} aria-live="polite">
            {fresh && <h1>Namaste{userName ? `, ${userName}` : ""}</h1>}
            {readyToPost ? <p>{signedIn ? photoInvitation(answers, isTelugu) : "Sign in to share your gold story with the community."}</p>
              : thinking ? <span className="ga-typing" role="status" aria-label="Thinking"><i /><i /><i /></span>
              : <p>{fresh && topic ? `Let’s talk about “${topic}”. ` : ""}{questions[step]}</p>}
          </div>
          {error && <p role="alert" className="ga-error">{error}</p>}
          {voice.error && !voice.listening && interviewing && <p role="alert" className="ga-error">{VOICE_MESSAGES[voice.error][voiceLang === "te-IN" ? 1 : 0]}</p>}
          {interviewing ? <>
            {starters}
            {composer}
          </> : !signedIn ? <div className="ga-draft"><p>Sign in to upload your photo and share your story with the community.</p><button type="button" className="ga-gold" onClick={() => setLoginOpen(true)}>Sign in to continue</button></div> : <form className="ga-draft" onSubmit={save}>
            <p className="ga-photo-guide">Choose a photo that expresses what this experience meant to you. <a href="/?view=stories" target="_blank" rel="noopener noreferrer">See the Stories page for inspiration (opens in a new tab)</a>.</p>
            <label className={`ga-drop${dragging ? " is-over" : ""}${photo ? " has-photo" : ""}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={dropPhoto}>
              {photo ? <><img src={photo} alt="Your selected story photo" /><span className="ga-change">{loading ? "Reading photo…" : "Change photo"}</span></> : <>
                <ImagePlus size={40} aria-hidden="true" />
                <strong>{loading ? "Reading photo…" : "Upload a photo that tells your story"}</strong>
                <small>Drop it here or click to browse. JPG, PNG or WebP, up to 10 MB. Use a photo you have permission to share.</small>
              </>}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void choosePhoto(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {photo && <div className="ga-fields">
              <input aria-label="Story title" className="ga-title" required maxLength={120} value={title} placeholder="Give your story a title" onChange={e => setTitle(e.target.value)} />
              <label htmlFor="gold-story-summary">Story summary · review and edit before posting</label>
              <textarea id="gold-story-summary" aria-label="Story summary" required maxLength={5000} rows={7} value={body} onChange={e => setBody(e.target.value)} />
              <small>{body.length}/5000 characters</small>
              <div className="ga-post-row"><small>Your story and photo will appear in Posts for the community to read.</small><button type="submit" className="ga-gold" disabled={loading}>Post</button></div>
            </div>}
          </form>}
        </section>
      </div> : <div className="ga-scroll" ref={feedRef}>
        {selected ? <article className="ga-read">
          <button type="button" className="ga-back" onClick={() => open("posts")}><ArrowLeft size={16} aria-hidden="true" />{t("All posts", "అన్ని పోస్టులు")}</button>
          <div {...tiltable} className="ga-frame"><GoldStoryImage src={selected.photo} alt={selected.title} /></div>
          <h1>{selected.title}</h1>
          <small>{t("Community story", "సమాజ కథ")} · {formatDate(selected.createdAt, isTelugu)}</small>
          <p>{displayGoldStory(selected.body)}</p>{selected.userId === localStorage.getItem("userId") && selected.chatHistory && <details><summary>{t("Chat history", "చాట్ చరిత్ర")}</summary><p style={{ whiteSpace: "pre-wrap" }}>{selected.chatHistory}</p></details>}
        </article> : <div className="ga-posts">
          {posted && <p role="status" className="ga-success"><Check size={18} aria-hidden="true" />{t("Your story is posted.", "మీ కథ పోస్ట్ చేయబడింది.")}</p>}
          {error && <p role="alert" className="ga-error">{error}</p>}
          <h1>{t("Gold Stories from Our Community", "మా సమాజంలోని బంగారు కథలు")}</h1>
          {postsError && <p role="alert">{isTelugu ? "పోస్టులను లోడ్ చేయలేకపోయాం. దయచేసి మళ్లీ ప్రయత్నించండి." : postsError} <button type="button" onClick={() => setHistoryRefresh(value => value + 1)}>{t("Retry", "మళ్లీ ప్రయత్నించండి")}</button></p>}
          <p className="ga-posts-intro">{t("Explore gold stories, memories, and experiences shared by our members.", "మా సభ్యులు పంచుకున్న బంగారు కథలు, జ్ఞాపకాలు మరియు అనుభవాలను చదవండి.")}</p>
          {posts.length > 0 && <div className="ga-feed-tools">
            <label className="ga-feed-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label={t("Search community posts", "సమాజ కథలను వెతకండి")} placeholder={t("Search stories…", "కథలను వెతకండి…")} value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></label>
            <p role="status">{matches.length ? isTelugu ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, matches.length)} / ${matches.length} పోస్టులు` : `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, matches.length)} of ${matches.length} posts` : t("No matching posts", "సరిపోలే పోస్టులు లేవు")}</p>
          </div>}
          {posts.length ? <><div className="ga-grid">{visiblePosts.map(post => <button {...tiltable} type="button" className="ga-card" key={post.id} onClick={() => open(post.id)}>
            <GoldStoryImage src={post.photo} alt="" /><strong>{post.title}</strong><span>{displayGoldStory(post.body)}</span><small>{formatDate(post.createdAt, isTelugu)}</small>
          </button>)}</div>
          {matches.length === 0 && <div className="ga-empty"><p>{t("No stories match your search.", "మీ వెతుకులాటకు సరిపోయే కథలు లేవు.")}</p><button type="button" className="ga-gold" onClick={() => { setQuery(""); setPage(1); }}>{t("Clear search", "వెతుకులాటను తొలగించండి")}</button></div>}
          {pageCount > 1 && <nav className="ga-pagination" aria-label={t("Post pages", "పోస్టుల పేజీలు")}><button type="button" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}>{t("Previous", "మునుపటి")}</button><span>{isTelugu ? `పేజీ ${currentPage} / ${pageCount}` : `Page ${currentPage} of ${pageCount}`}</span><button type="button" disabled={currentPage === pageCount} onClick={() => changePage(currentPage + 1)}>{t("Next", "తదుపరి")}</button></nav>}
          </> : <div className="ga-empty"><p>{t("No community stories yet. Be the first to share a memory connected to gold.", "ఇంకా సమాజ కథలు లేవు. బంగారంతో ముడిపడిన మీ జ్ఞాపకాన్ని ముందుగా పంచుకోండి.")}</p><button type="button" className="ga-gold" onClick={() => start()}>{t("Share My Story", "మీ కథను పంచుకోండి")}</button></div>}
        </div>}
      </div>}
    </main>
    <dialog ref={discardDialogRef} className="ga-discard-dialog" aria-labelledby="ga-discard-title" aria-describedby="ga-discard-description">
      <div className="ga-discard-icon"><SquarePen size={26} aria-hidden="true" /></div>
      <h2 id="ga-discard-title">Save this chat before starting a new one?</h2>
      <p id="ga-discard-description">Save your conversation to reopen it from the sidebar later. You can save it before uploading a photo.</p>
      <div className="ga-discard-actions">
        {chatSaveError && <p role="alert">{chatSaveError}</p>}
        <button type="button" className="ga-continue" disabled={thinking || savingChat} onClick={() => void finishChat(true)}>{savingChat ? "Saving…" : "Save chat and start new"}</button>
        <button type="button" className="ga-discard" disabled={savingChat} autoFocus onClick={() => { discardDialogRef.current?.close(); open("chat"); }}>Continue story</button>
        <button type="button" className="ga-discard" disabled={thinking || savingChat} onClick={() => void finishChat(false)}>Discard and start new</button>
      </div>
    </dialog>
    {loginOpen && <JourneyLoginModal open sessionId="" onClose={() => setLoginOpen(false)} onSuccess={() => {
      setSignedIn(Boolean(localStorage.getItem("userId"))); setLoginOpen(false); setError("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }} />}
  </div>;
}