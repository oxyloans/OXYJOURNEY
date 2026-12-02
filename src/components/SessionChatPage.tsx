import { useEffect, useRef, useState } from "react";
import Icon3D from "./Icon3D";
import PageNavigation from "./PageNavigation";
import JourneyLoginModal from "./JourneyLoginModal";
import { isAdminView, getChatToken, getChatPresence, markChatPresence, getSharedSession, getSharedMessages, postSharedMessage, setSessionRoleOverride, subscribeSharedMessages, SessionChatError, type ChatPresence, type SharedMessage, type SharedSession } from "../services/sessionChatApi";
import { LOGO } from "../data/journeyData";
import "./SessionChatPage.css";

type LocalMessage = SharedMessage & { state?: "sending" | "failed"; error?: string };
function Icon({ name, ...props }: { name: "chat" | "send" | "link" | "arrow" | "refresh" | "mic"; [key: string]: unknown }) {
  const paths = { chat: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9H13a8.5 8.5 0 0 1 8 8v.5Z", send: "m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13", link: "M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2", arrow: "m12 19-7-7 7-7M5 12h14", refresh: "M20 7v5h-5M4 17v-5h5M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2", mic: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Zm-7 9v1a7 7 0 0 0 14 0v-1M12 19v3M8 22h8" };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]} /></svg>;
}
function combine(previous: LocalMessage[], incoming: SharedMessage[]) {
  const map = new Map(previous.map(m => [`${m.senderId}:${m.clientMessageId}`, m]));
  for (const message of incoming) map.set(`${message.senderId}:${message.clientMessageId}`, message);
  return [...map.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || (Number(a.id) || 0) - (Number(b.id) || 0));
}
const initialOf = (name?: string) => (name || "").trim().charAt(0).toUpperCase() || "•";
const STARTERS = ["Hello 👋 Thanks for connecting", "When is a good time to talk?", "Could you share a few more details?"];
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const SpeechRecognitionCtor = typeof window === "undefined" ? null : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

export default function SessionChatPage({ sessionId, embedded = false, roleOverride }: { sessionId: string; embedded?: boolean; roleOverride?: "USER" | "PARTNER" }) {
  const valid = /^[A-Za-z0-9_-]{1,128}$/.test(sessionId);
  const [authenticated, setAuthenticated] = useState(true) // no login needed to open a shared chat link;
  const [loginOpen, setLoginOpen] = useState(false);
  const [session, setSession] = useState<SharedSession | null>(null);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [lastSync, setLastSync] = useState("");
  const [notice, setNotice] = useState("");
  const [listening, setListening] = useState(false);
  const [presence, setPresence] = useState<ChatPresence | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const draftRef = useRef("");
  const followBottom = useRef(true);
  const refresh = useRef<() => void>(() => {});
  const mounted = useRef(true);
  const sendLock = useRef(false);
  const recognition = useRef<any>(null);
  const voiceStopRequested = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      try { recognition.current?.abort(); } catch { /* recognition already stopped */ }
    };
  }, []);
  useEffect(() => { if (roleOverride) setSessionRoleOverride(sessionId, roleOverride); }, [sessionId, roleOverride]);

  useEffect(() => {
    setSession(null); setMessages([]); setLastSync(""); setError(""); setBlocked(false);
    if (!valid || !authenticated) { setLoading(false); return; }
    let active = true, busy = false, cursor = "", terminal = false;
    const controller = new AbortController();
    async function sync() {
      if (!active || busy || terminal || !navigator.onLine || document.hidden) return;
      busy = true;
      try {
        const current = await getSharedSession(sessionId, controller.signal);
        if (!active) return;
        setSession(current);
        // Fetch all pages, retaining the server cursor for subsequent refreshes.
        let more = true;
        while (more && active) {
          const page = await getSharedMessages(sessionId, cursor, controller.signal);
          if (!active) return;
          if (page.hasMore && page.nextCursor === cursor) throw new Error("The chat service returned an invalid message cursor.");
          setMessages(prev => combine(prev, page.messages));
          cursor = page.nextCursor;
          more = page.hasMore;
        }
        setError(""); setLastSync(new Date().toISOString());
      } catch (err) {
        if (!active) return;
        if (err instanceof SessionChatError && err.status === 401) {
          setAuthenticated(false); setLoginOpen(true);
        } else {
          if (err instanceof SessionChatError && [403, 404].includes(err.status)) { terminal = true; setBlocked(true); }
          setError(err instanceof Error ? err.message : "Could not refresh messages.");
        }
      } finally { busy = false; if (active) setLoading(false); }
    }
    setLoading(true);
    refresh.current = () => { terminal = false; setBlocked(false); void sync(); };
    const onOnline = () => { setOnline(true); void sync(); };
    const onOffline = () => setOnline(false);
    const onVisible = () => { if (!document.hidden) void sync(); };
    // Messages arrive instantly over a live stream; the slow poll is only a safety net.
    const unsubscribe = subscribeSharedMessages(sessionId, {
      onMessage: message => { if (active) { setMessages(prev => combine(prev, [message])); setLastSync(new Date().toISOString()); setError(""); } },
      onOpen: () => void sync(),
    });
    const timer = window.setInterval(() => void sync(), 30000);
    window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    void sync();
    return () => { active = false; controller.abort(); unsubscribe(); clearInterval(timer); refresh.current = () => {}; window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); document.removeEventListener("visibilitychange", onVisible); };
  }, [sessionId, valid, authenticated]);

  useEffect(() => {
    if (!valid || !authenticated || isAdminView()) return;
    let active = true;
    const controller = new AbortController();
    const roleFromUrl = (window.location.pathname.match(/\/chat\/[^/]+\/(user|partner)\/?$/i)?.[1] || new URLSearchParams(window.location.search).get("role") || "partner").toUpperCase();
    const role = roleFromUrl === "USER" ? "USER" : "PARTNER";
    const heartbeat = async () => {
      try {
        const next = await markChatPresence(sessionId, role, controller.signal);
        if (active) setPresence(next);
      } catch {
        try { const next = await getChatPresence(sessionId, controller.signal); if (active) setPresence(next); } catch { /* presence is optional */ }
      }
    };
    void heartbeat();
    const timer = window.setInterval(() => { if (!document.hidden) void heartbeat(); }, 30000);
    const onVisible = () => { if (!document.hidden) void heartbeat(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; controller.abort(); clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [sessionId, valid, authenticated]);

  useEffect(() => {
    if (followBottom.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);
  useEffect(() => {
    if (textarea.current) { textarea.current.style.height = "auto"; textarea.current.style.height = `${Math.min(textarea.current.scrollHeight, 140)}px`; }
    draftRef.current = draft;
  }, [draft]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 3000); return () => clearTimeout(timer); }, [notice]);

  async function send(existing?: LocalMessage) {
    if (!session || sendLock.current || !online || blocked) return;
    const content = existing?.content ?? draft.trim();
    if (!content || content.length > 4000) return;
    const message: LocalMessage = { id: existing?.id ?? crypto.randomUUID(), clientMessageId: existing?.clientMessageId ?? crypto.randomUUID(), senderId: session.currentUserId, content, createdAt: existing?.createdAt ?? new Date().toISOString(), state: "sending" };
    followBottom.current = true; sendLock.current = true; setSending(true);
    setMessages(prev => combine(prev, [message]));
    if (!existing) setDraft("");
    try {
      const saved = await postSharedMessage(sessionId, content, message.clientMessageId);
      if (mounted.current) { setMessages(prev => combine(prev, [saved])); refresh.current(); }
    } catch (err) {
      if (!mounted.current) return;
      setMessages(prev => prev.map(m => m.clientMessageId === message.clientMessageId && m.state ? { ...m, state: "failed", error: "Could not send. Try again." } : m));
      if (err instanceof SessionChatError && err.status === 401) { setDraft(current => current || content); setAuthenticated(false); setLoginOpen(true); }
      if (err instanceof SessionChatError && err.status === 403) { setBlocked(true); setError(err.message); }
    } finally { sendLock.current = false; if (mounted.current) setSending(false); }
  }
  function toggleVoiceInput() {
    if (!SpeechRecognitionCtor || !canSend) return;
    if (recognition.current) {
      voiceStopRequested.current = true;
      try { recognition.current.stop(); } catch { /* recognition already stopped */ }
      return;
    }

    const engine = new SpeechRecognitionCtor();
    let base = draftRef.current.trim();
    voiceStopRequested.current = false;
    engine.lang = "te-IN";
    engine.continuous = true;
    engine.interimResults = true;
    engine.maxAlternatives = 1;
    engine.onstart = () => {
      recognition.current = engine;
      setListening(true);
    };
    engine.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript || "";
      }
      const nextDraft = `${base}${base && transcript ? " " : ""}${transcript}`.slice(0, 4000);
      draftRef.current = nextDraft;
      setDraft(nextDraft);
    };
    engine.onerror = (event: any) => {
      const permissionBlocked = event?.error === "not-allowed" || event?.error === "service-not-allowed";
      if (permissionBlocked) {
        voiceStopRequested.current = true;
        setNotice("మైక్రోఫోన్ అనుమతిని ప్రారంభించి మళ్లీ ప్రయత్నించండి.");
      } else if (event?.error !== "no-speech" && event?.error !== "aborted") {
        voiceStopRequested.current = true;
        setNotice("వాయిస్ ఇన్‌పుట్ పనిచేయలేదు. మళ్లీ ప్రయత్నించండి.");
      }
    };
    engine.onend = () => {
      if (!voiceStopRequested.current && mounted.current) {
        // Some browsers end a continuous recognition session after a silence.
        // Resume automatically; only a second microphone click should stop it.
        base = draftRef.current.trim();
        window.setTimeout(() => {
          if (!voiceStopRequested.current && mounted.current) {
            try { engine.start(); }
            catch { voiceStopRequested.current = true; recognition.current = null; setListening(false); }
          }
        }, 150);
        return;
      }
      recognition.current = null;
      setListening(false);
      textarea.current?.focus();
    };
    try { engine.start(); }
    catch { setNotice("వాయిస్ ఇన్‌పుట్‌ను ప్రారంభించలేకపోయాం."); }
  }
  async function copyLink() {
    // Share the other side's link: the partner copies the user's link and the user copies the partner's.
    const side = me?.role === "USER" ? "partner" : "user";
    const url = `${window.location.origin}/oxy-journey/chat/${encodeURIComponent(sessionId)}/${side}`;
    try { await navigator.clipboard.writeText(url); setNotice("Conversation link copied"); }
    catch { setNotice("Copy the conversation link from your browser address bar."); }
  }
  const me = session?.participants.find(p => p.userId === session.currentUserId);
  const other = session?.participants.find(p => p.userId !== session.currentUserId);
  const adminView = isAdminView();
  const canSend = Boolean(session && online && authenticated && !blocked && !adminView);
  const status = !online ? "You are offline" : loading ? "Connecting…" : blocked ? "Conversation unavailable" : error ? "Waiting to reconnect" : lastSync ? "Conversation connected" : "Sign in to connect";

  const connected = Boolean(lastSync && online && !blocked && !error);
  const youName = adminView ? "Admin (read-only)" : me ? (me.role === "PARTNER" ? "Journey partner" : "Journey user") : "";
  const otherStatus = me?.role === "USER" ? presence?.partnerStatus : presence?.userStatus;
  const otherStatusLabel = otherStatus === "ACTIVE" ? "Active now" : otherStatus ? "Inactive" : "Status unavailable";

  return <div className={`oj-chat-page sc-page ${embedded ? "oj-chat-embedded" : ""}`}>
    <header className="oj-chat-brand sc-top">
      <a href="/" className="oj-chat-logo"><img src={LOGO} width={340} height={63} decoding="async" alt="OXY Journeys" /></a>
      {!embedded && <PageNavigation page="chat" />}
    </header>

    <main className="oj-chat-shell sc-shell">
      <aside className="oj-chat-sidebar sc-side">
        <div className="sc-hero">
          <div className="sc-stage">
            <span className="sc-orbit sc-orbit-a" /><span className="sc-orbit sc-orbit-b" />
            <Icon3D palette="violet" size={60}>
              <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9H13a8.5 8.5 0 0 1 8 8v.5Z" stroke="currentColor" />
            </Icon3D>
          </div>
        </div>

        <div className={`sc-pill ${connected ? "is-on" : ""}`} role="status"><i />{status}</div>

        <div className="oj-chat-people sc-people">
          <h2>In this conversation</h2>
          {session ? <div className="sc-people-list">
            {session.participants.map((person, index) => <div key={person.userId} className="sc-person">
              <span className={`sc-avatar ${person.role === "PARTNER" ? "is-partner" : ""}`}>{initialOf(person.name)}</span>
              <div><strong>{person.name}{person.userId === session.currentUserId && person.name !== "You" ? " (You)" : ""}</strong><span>{person.role === "PARTNER" ? "Journey partner" : "Journey user"}</span></div>
              {index === 0 && session.participants.length > 1 && <i className="sc-link" aria-hidden="true" />}
            </div>)}
          </div> : <p>Sign in to view the people in this conversation.</p>}
        </div>

      </aside>

      <section className="oj-chat-window sc-window" aria-label="Session conversation">
        <header className="oj-chat-window-header sc-head">
          <span className="sc-avatar is-partner sc-head-avatar">{other ? initialOf(other.name) : <Icon name="chat" />}</span>
          <div className="oj-chat-heading"><h2>{other?.name || "Your journey chat"}</h2><p><span className={`oj-chat-status-dot ${otherStatus === "ACTIVE" ? "is-connected" : ""}`} />{adminView ? status : otherStatusLabel}</p></div>
          <button className="oj-chat-icon-button" onClick={() => refresh.current()} aria-label="Refresh conversation" disabled={!authenticated || loading}><Icon name="refresh" /></button>
          <button className="oj-chat-share-button" onClick={copyLink} disabled={!valid}><Icon name="link" /><span>Copy link</span></button>
        </header>
        {error && <div role="alert" className="oj-chat-alert">{error}<button onClick={() => refresh.current()}>Try again</button></div>}
        {!online && <div className="oj-chat-alert" role="status">You are offline. Your draft is here; reconnect to send messages.</div>}

        <div ref={list} className="oj-chat-messages sc-messages" onScroll={() => { if (list.current) followBottom.current = list.current.scrollHeight - list.current.scrollTop - list.current.clientHeight < 80; }} role="log" aria-label="Messages" aria-live="polite" aria-relevant="additions text" aria-busy={loading}>
          {!valid ? <div className="oj-chat-empty sc-empty"><Icon3D palette="blue" size={54}><path d="M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2" stroke="currentColor" /></Icon3D><h3>This link is incomplete</h3><p>Please open the full conversation link you received on WhatsApp.</p><a href="/">Explore journeys</a></div>
          : !authenticated ? <div className="oj-chat-empty sc-empty"><Icon3D palette="violet" size={54}><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9H13a8.5 8.5 0 0 1 8 8v.5Z" stroke="currentColor" /></Icon3D><span className="oj-chat-eyebrow">WELCOME TO YOUR JOURNEY</span><h3>Let’s connect.</h3><p>Sign in with the mobile number linked to this journey to join your shared conversation.</p><button className="oj-chat-primary" onClick={() => setLoginOpen(true)}>Sign in to join <Icon name="arrow" style={{ transform: "rotate(180deg)" }} /></button><small>Continue your journey together.</small></div>
          : loading && !messages.length ? <div className="oj-chat-empty sc-empty"><span className="oj-chat-loader" /><h3>Opening your conversation…</h3></div>
          : !messages.length ? <div className="oj-chat-empty sc-empty">
              <Icon3D palette={blocked ? "violet" : "blue"} size={58}><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9H13a8.5 8.5 0 0 1 8 8v.5Z" stroke="currentColor" /></Icon3D>
              <h3>{blocked ? "Unable to join this conversation" : error ? "Waiting for the chat service" : other ? `Say hello to ${other.name}` : "Your next step starts here"}</h3>
              <p>{blocked ? "This conversation is unavailable for your account. Please check the link or sign in with the correct mobile number." : error ? "Use Try again to reconnect." : "Share your requirements and start the conversation. Everything you send here stays in this shared space."}</p>
              {canSend && <div className="sc-starters">{STARTERS.map(text => <button key={text} type="button" onClick={() => { setDraft(text); textarea.current?.focus(); }}>{text}</button>)}</div>}
            </div>
          : <div className="sc-thread">{messages.map((m, index) => {
              const own = m.senderId === session?.currentUserId;
              const sender = session?.participants.find(person => person.userId === m.senderId);
              const senderName = sender?.name || "Participant";
              const showDate = index === 0 || dateLabel(messages[index - 1].createdAt) !== dateLabel(m.createdAt);
              const previous = messages[index - 1];
              const grouped = !showDate && previous && previous.senderId === m.senderId;
              return <div key={`${m.senderId}:${m.clientMessageId}`}>
                {showDate && <div className="oj-chat-date sc-date"><span>{dateLabel(m.createdAt)}</span></div>}
                <div className={`oj-chat-message-row sc-row ${own ? "is-own" : "is-other"} ${grouped ? "is-grouped" : ""}`}>
                  {!own && (grouped ? <span className="sc-avatar-spacer" /> : <span className="sc-avatar is-partner sc-msg-avatar" aria-hidden="true">{initialOf(senderName)}</span>)}
                  <div className={`oj-chat-bubble sc-bubble ${m.state === "failed" ? "is-failed" : ""}`}>
                    {!own && !grouped && <strong className="oj-chat-sender sc-sender">{senderName}</strong>}
                    <p>{m.content}</p>
                    <div className="oj-chat-message-meta sc-meta"><time dateTime={m.createdAt}>{timeLabel(m.createdAt)}</time>{own && <span>{m.state === "sending" ? "Sending…" : m.state === "failed" ? "Not sent" : "Sent"}</span>}</div>
                    {m.state === "failed" && <button className="oj-chat-retry" onClick={() => void send(m)} disabled={!canSend || sending}>Retry message</button>}
                  </div>
                </div>
              </div>;
            })}</div>}
        </div>

        <footer className="oj-chat-composer sc-composer">
          <form onSubmit={e => { e.preventDefault(); void send(); }}>
            <label className="oj-chat-sr-only" htmlFor="journey-message">Message your journey partner</label>
            <textarea ref={textarea} id="journey-message" placeholder={adminView ? "Admin view is read-only" : canSend ? "Write a message…" : "Sign in and connect to start chatting"} value={draft} onChange={e => setDraft(e.target.value)} maxLength={4000} rows={1} disabled={!canSend} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !window.matchMedia("(max-width: 640px)").matches) { e.preventDefault(); void send(); } }} />
            {SpeechRecognitionCtor && <button type="button" className={`oj-chat-voice${listening ? " is-listening" : ""}`} onClick={toggleVoiceInput} disabled={!canSend || sending} aria-label={listening ? "తెలుగు వాయిస్ ఇన్‌పుట్ ఆపండి" : "తెలుగులో మాట్లాడండి"} title={listening ? "వినడం ఆపండి" : "తెలుగులో మాట్లాడండి"}><Icon name="mic" /></button>}
            <button type="submit" className="oj-chat-send sc-send" disabled={!canSend || sending || !draft.trim()} aria-label="Send message"><Icon name="send" /></button>
          </form>
          <div className="oj-chat-composer-caption"><span>{adminView ? "Viewing as Admin (read-only)" : me ? `Chatting as ${youName}` : "Sign in to start your conversation"}</span>{draft.length > 3500 ? <span>{4000 - draft.length} characters left</span> : <span>Enter to send · Shift+Enter for a new line</span>}</div>
        </footer>
      </section>
    </main>
    <div role="status" aria-live="polite" className={notice ? "oj-chat-toast" : "oj-chat-sr-only"}>{notice}</div>
    <JourneyLoginModal open={loginOpen && valid} sessionId={sessionId} onClose={() => setLoginOpen(false)} onSuccess={auth => { if (!auth.accessToken) throw new Error("Login did not return an access token. Please contact support."); setLoginOpen(false); setAuthenticated(true); }} />
  </div>;
}
