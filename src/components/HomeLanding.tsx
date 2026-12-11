import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import Icon3D from "./Icon3D";
import HomeHeader from "./HomeHeader";
import { LanguageToggle, translatePrefill, useLanguage } from "../i18n/LanguageContext";
import LoanPromotionCard from "./LoanPromotionCard";
import { LIFE_STAGE_EXAMPLES, LIFE_STAGES, TOP_CLASSIFICATIONS, classificationSuggestions } from "../data/journeyData";
// @ts-ignore CSS is loaded by the bundler; TypeScript may not have a CSS module declaration.
import "./HomeLanding.css";
import FloatingTollFreeHelpline from "./FloatingTollFreeHelpline";

export type ChatStart = {
  /** First message to send automatically when the chat opens. */
  prompt?: string;
  /** Opens the chat under this classification (e.g. "Doctor"). */
  classification?: string;
  /** Opens the chat on a life stage. */
  stageId?: string;
  /** Opens the chat with this sidebar view selected. */
  view?: "life-cycle" | "profession";
};

type HomeLandingProps = {
  onStart: (start?: ChatStart) => void;
  onBusinessCard: () => void;
};

type Prefill = { text: string; kind: "life" | "profession"; stageId?: string; classification?: string };

const SpeechRecognitionCtor = typeof window === "undefined"
  ? null
  : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

/** Ready-made messages built from every life-stage and profession catalogue entry. */
const PREFILLS: Prefill[] = [
  ...LIFE_STAGES.flatMap(stage =>
    (LIFE_STAGE_EXAMPLES[stage.id] || []).map(text => ({ text, kind: "life" as const, stageId: stage.id }))
  ),
  ...TOP_CLASSIFICATIONS.flatMap(item =>
    classificationSuggestions(item).map(text => ({ text, kind: "profession" as const, classification: item.name }))
  ),
];

/** Card that tilts toward the pointer. */
function TiltCard({ className, onClick, children }: { className: string; onClick: () => void; children: ReactNode }) {
  function move(event: MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
    event.currentTarget.style.setProperty("--rx", `${(-y * 12).toFixed(2)}deg`);
  }
  function leave(event: MouseEvent<HTMLButtonElement>) {
    event.currentTarget.style.setProperty("--ry", "0deg");
    event.currentTarget.style.setProperty("--rx", "0deg");
  }
  return (
    <button type="button" className={className} onClick={onClick} onMouseMove={move} onMouseLeave={leave}>
      {children}
    </button>
  );
}

export default function HomeLanding({ onStart, onBusinessCard }: HomeLandingProps) {
  const { isTelugu, t } = useLanguage();
  const [prompt, setPrompt] = useState("");
  const [listening, setListening] = useState(false);
  const [prefillOffset, setPrefillOffset] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const promptRef = useRef("");
  const recognitionRef = useRef<any>(null);
  const voiceStopRequested = useRef(false);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
    promptRef.current = prompt;
  }, [prompt]);

  useEffect(() => () => {
    voiceStopRequested.current = true;
    try { recognitionRef.current?.abort(); } catch { /* recognition already stopped */ }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPrefillOffset(offset => (offset + 4) % PREFILLS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const visiblePrefills = Array.from({ length: Math.min(3, PREFILLS.length) }, (_, offset) =>
    PREFILLS[(prefillOffset + offset) % PREFILLS.length]
  );

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = prompt.trim();
    if (text) onStart({ prompt: text });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  function toggleVoiceInput() {
    if (!SpeechRecognitionCtor) return;
    if (recognitionRef.current) {
      voiceStopRequested.current = true;
      try { recognitionRef.current.stop(); } catch { /* recognition already stopped */ }
      return;
    }

    const engine = new SpeechRecognitionCtor();
    let base = promptRef.current.trim();
    voiceStopRequested.current = false;
    engine.lang = isTelugu ? "te-IN" : "en-IN";
    engine.continuous = true;
    engine.interimResults = true;
    engine.maxAlternatives = 1;
    engine.onstart = () => {
      recognitionRef.current = engine;
      setListening(true);
    };
    engine.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript || "";
      }
      const nextPrompt = `${base}${base && transcript ? " " : ""}${transcript}`.slice(0, 4000);
      promptRef.current = nextPrompt;
      setPrompt(nextPrompt);
    };
    engine.onerror = (event: any) => {
      if (event?.error !== "no-speech" && event?.error !== "aborted") {
        voiceStopRequested.current = true;
      }
    };
    engine.onend = () => {
      if (!voiceStopRequested.current) {
        base = promptRef.current.trim();
        window.setTimeout(() => {
          if (!voiceStopRequested.current) {
            try { engine.start(); }
            catch { voiceStopRequested.current = true; recognitionRef.current = null; setListening(false); }
          }
        }, 150);
        return;
      }
      recognitionRef.current = null;
      setListening(false);
      inputRef.current?.focus();
    };
    try { engine.start(); }
    catch { voiceStopRequested.current = true; }
  }

  return (
    <div className="hl-page">
      <HomeHeader onAssistant={() => onStart()} rightSlot={<LanguageToggle />} />

      <main className="hl-main">
        <section className="hl-hero hl-shell">
          <h1>{t("Choose a journey to get started", "ప్రారంభించడానికి ఒక జర్నీని ఎంచుకోండి")}</h1>
          <p className="hl-sub">{t("Explore loans, jobs, study abroad and more. Tell us what you need from these journeys.", "లోన్స్, ఉద్యోగాలు, విదేశీ విద్య మరియు మరిన్ని జర్నీలను అన్వేషించండి. వీటిలో మీకు ఏమి కావాలో చెప్పండి.")}</p>

          <form className="hl-prompt" onSubmit={submit}>
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={event => setPrompt(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder={t("Tell us what you need: loans, jobs, study abroad…", "మీకు ఏమి కావాలో చెప్పండి: లోన్స్, ఉద్యోగాలు, విదేశీ విద్య…")}
              aria-label={t("Tell us what you need", "మీకు ఏమి కావాలో చెప్పండి")}
            />
            {SpeechRecognitionCtor && <button type="button" className={`hl-voice${listening ? " is-listening" : ""}`} onClick={toggleVoiceInput} aria-pressed={listening} aria-label={listening ? t("Stop voice input", "వాయిస్ ఇన్‌పుట్ ఆపండి") : t("Start voice input", "వాయిస్ ఇన్‌పుట్ ప్రారంభించండి")} title={listening ? t("Stop recording", "రికార్డింగ్ ఆపండి") : t("Speak your message", "మీ సందేశాన్ని మాట్లాడండి")}>
              {listening
                ? <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" /></svg>
                : <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>}
            </button>}
            <button type="submit" className="hl-send" disabled={!prompt.trim()} aria-label={t("Start my journey", "నా జర్నీని ప్రారంభించండి")}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" /></svg>
            </button>
          </form>

          <div className="hl-quick" aria-label={t("Suggested messages", "సూచించిన సందేశాలు")} aria-live="polite">
            {visiblePrefills.map(item => (
              <button
                key={item.text}
                type="button"
                className={item.kind === "life" ? "is-life" : "is-pro"}
                title={item.kind === "life" ? "Opens the matching Life Journey" : "Opens the matching Profession"}
                onClick={() =>
                  onStart(
                    item.kind === "life"
                      ? { stageId: item.stageId, prompt: isTelugu ? translatePrefill(item.text) : item.text }
                      : { view: "profession", classification: item.classification, prompt: item.text }
                  )
                }
              >
                <i aria-hidden="true" />
                {isTelugu ? translatePrefill(item.text) : item.text}
              </button>
            ))}
          </div>
        </section>

        <section className="hl-loan-promo hl-shell" aria-label="OXYLoans">
          <LoanPromotionCard />
        </section>

        <section className="hl-section hl-shell" aria-labelledby="hl-explore-title">
          <h2 id="hl-explore-title">{t("Explore OXYJOURNEYS", "OXYJOURNEYSను అన్వేషించండి")}</h2>
          <div className="hl-cards">
            <TiltCard className="hl-card hl-card-life" onClick={() => onStart({ view: "life-cycle" })}>
              <span className="hl-card-icon">
                <Icon3D palette="violet">
                  <circle cx="6" cy="18" r="2.4" stroke="currentColor" />
                  <circle cx="18" cy="6" r="2.4" stroke="currentColor" />
                  <path d="M8 16.5 16 7.5" stroke="currentColor" />
                </Icon3D>
              </span>
              <strong>Life Journeys</strong>
              <span>Navigate life&rsquo;s stages</span>
            </TiltCard>

            <TiltCard className="hl-card hl-card-pro" onClick={() => onStart({ view: "profession" })}>
              <span className="hl-card-icon">
                <Icon3D palette="green">
                  <rect x="3" y="7" width="18" height="13" rx="2.5" stroke="currentColor" />
                  <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18" stroke="currentColor" />
                </Icon3D>
              </span>
              <strong>Professions</strong>
              <span>Find the right people</span>
            </TiltCard>

            <TiltCard className="hl-card hl-card-bc" onClick={onBusinessCard}>
              <span className="hl-card-icon">
                <Icon3D palette="blue">
                  <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" />
                  <circle cx="9" cy="11" r="1.8" stroke="currentColor" />
                  <path d="M6.5 16c.4-1.4 1.4-2.1 2.5-2.1s2.1.7 2.5 2.1M14 10h4M14 13.5h3" stroke="currentColor" />
                </Icon3D>
              </span>
              <strong>Business Card</strong>
              <span>Upload &amp; get connected</span>
            </TiltCard>
          </div>
        </section>
      </main>

      <FloatingTollFreeHelpline />
      <footer className="hl-footer hl-privacy-footer">
        <p>© OXYJOURNEYS · <a href="/privacy-policy">Privacy policy</a></p>
      </footer>
    </div>
  );
}
