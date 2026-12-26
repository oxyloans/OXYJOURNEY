import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LOGO } from "../data/journeyData";
import { LanguageToggle, useLanguage } from "../i18n/LanguageContext";
import "./PrivacyPolicy.css";

const email = "support@askoxy.ai";

export default function DeleteAccountRequest() {
  const { language } = useLanguage();
  const text = language === "te"
    ? {
        title: "ఖాతా తొలగింపు అభ్యర్థన",
        intro: "మీ OXYJOURNEYS ఖాతాను తొలగించాలనుకుంటే, దయచేసి మా మద్దతు బృందానికి ఇమెయిల్ ద్వారా అభ్యర్థన పంపండి.",
        contact: "ఈ ఇమెయిల్‌కు రాయండి:",
        details: "మీ అభ్యర్థనను ధృవీకరించి ప్రాసెస్ చేయడానికి మీ ఖాతాతో అనుబంధించిన మొబైల్ నంబర్‌ను చేర్చండి. మీ పాస్‌వర్డ్ లేదా OTPను పంపవద్దు.",
        back: "జర్నీకి తిరిగి వెళ్లండి",
      }
    : {
        title: "Request account deletion",
        intro: "To request deletion of your OXYJOURNEYS account, please email our support team.",
        contact: "Send your request to:",
        details: "Include the mobile number associated with your account so we can verify and process your request. Do not send your password or OTP.",
        back: "Back to your journey",
      };

  return (
    <div className="privacy-page">
      <header className="privacy-header">
        <a className="privacy-brand" href="/" aria-label="OXYJOURNEYS home"><img src={LOGO} alt="OXYJOURNEYS" /></a>
        <div className="privacy-header-actions">
          <LanguageToggle />
          <a className="privacy-back" href="/oxy-journey"><ArrowLeft size={16} aria-hidden="true" /> {text.back}</a>
        </div>
      </header>
      <main className="privacy-main" lang={language}>
        <div className="privacy-heading">
          <span className="privacy-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
          <p className="privacy-eyebrow">OXYJOURNEYS</p>
          <h1>{text.title}</h1>
        </div>
        <div className="privacy-notice">{text.intro}</div>
        <article className="privacy-content">
          <section>
            <h2>{text.contact}</h2>
            <p><a href={"mailto:" + email + "?subject=Account%20deletion%20request"}>{email}</a></p>
            <p>{text.details}</p>
          </section>
        </article>
      </main>
      <footer className="privacy-footer"><a href="/">OXYJOURNEYS</a><span aria-hidden="true">·</span>{text.title}</footer>
    </div>
  );
}
