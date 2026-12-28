import { useEffect, useRef, useState } from "react";
import { UserRound } from "lucide-react";
import { LOGO } from "../data/journeyData";
import { LanguageToggle, TELUGU_LOGO, useLanguage } from "../i18n/LanguageContext";
import "./GoldLanding.css";
type Props = { view: string; signedIn: boolean; onHome: () => void; onStories: () => void; onJourneys: () => void; onLogin: () => void };

export default function GoldHeader({ view, signedIn, onHome, onStories, onJourneys, onLogin }: Props) {
  const { isTelugu, t } = useLanguage();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!profileOpen) return;
    const close = (event: PointerEvent) => { if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setProfileOpen(false); profileRef.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, [profileOpen]);
  function logout() {
    for (const key of ["accessToken", "token", "refreshToken", "userId", "userMobile", "whatsappNumber", "mobileNumber", "primaryType", "userName"]) localStorage.removeItem(key);
    for (const key of ["goldStoryDraft", "vibeCodeSessionId", "vibeCodeChatContext", "oxyJourneyGuestPromptCount", "oxyJourneyPendingName"]) sessionStorage.removeItem(key);
    window.location.assign("/");
  }

  return (
    <header className="gold-header">
      <a className="gold-brand" href="/" aria-label={t("OXYJOURNEYS landing page", "OXYJOURNEYS హోమ్ పేజీ")} onClick={event => { event.preventDefault(); onHome(); window.scrollTo({ top: 0, behavior: "smooth" }); }}><img src={isTelugu ? TELUGU_LOGO : LOGO} alt="OXYJOURNEYS" width={340} height={63} />{!isTelugu && <span className="gold-brand-tagline">Every journey, one AI partner</span>}</a>
      <nav aria-label="Primary navigation">
        <a className={view === "landing" ? "active" : ""} href="/" onClick={event => { event.preventDefault(); onHome(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{t("Home", "హోమ్")}</a>
        <button className={view === "stories" ? "active" : ""} onClick={() => { onStories(); window.scrollTo({ top: 0 }); }}>{t("Stories", "కథలు")}</button>
        <button onClick={() => onJourneys()}>{t("Journeys", "జర్నీస్")}</button>
        <a className={view === "posts" ? "active" : ""} href="/post">{t("Posts", "పోస్టులు")}</a><a href="/privacy-policy">{t("Privacy Policy", "గోప్యతా విధానం")}</a>
      </nav>
      <div className="gold-header-actions">
        <LanguageToggle showEnglish />
        <div className="gold-profile" ref={profileRef} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setProfileOpen(false); }}>
          <button type="button" className="gold-signin" aria-expanded={signedIn ? profileOpen : undefined} aria-controls={signedIn ? "gold-profile-actions" : undefined} onClick={() => { if (signedIn) setProfileOpen(open => !open); else onLogin(); }}><UserRound size={19} /><span>{signedIn ? localStorage.getItem("userName") || t("My account", "నా ఖాతా") : t("Sign In", "లాగిన్")}</span></button>
          {signedIn && profileOpen && <div id="gold-profile-actions" className="gold-profile-actions"><button type="button" onClick={logout}>{t("Log out", "లాగ్ అవుట్")}</button></div>}
        </div>
      </div>
    </header>);
}
