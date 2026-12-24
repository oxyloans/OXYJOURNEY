import React, { useState, useRef, useEffect } from "react";
import { API_BASE_URL } from "../config";
import { LOGO as OXYJOURNEYS_LOGO } from "../data/journeyData";
import BorrowerLoginModal from "./BorrowerLoginModal";
import MessageMarkdown from "./MessageMarkdown";
import { useResizableSidebar } from "../hooks/useResizableSidebar";
import { translateUiText, useLanguage } from "../i18n/LanguageContext";

const ASK_OXY_LOGO = new URL("../assets/askoxy-logo.png", import.meta.url).href;
const TV_RADHAKRISHNA_LOGO = new URL(
  "../assets/tvradhakrishna-logo.png",
  import.meta.url,
).href;

const BASE_URL =
  typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:9876/api"
    : API_BASE_URL;

// Limits enforced by the backend (BorrowerFlowService) — checked here first so the borrower gets an instant, clear message.
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_FILES_PER_UPLOAD = 5;

// The chat is remembered in this browser so a refresh doesn't lose the application.
const STORAGE_KEY = "oxyloans_borrower_chat_v1";
const STORAGE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const LANGUAGE_KEY = "oxyloans_borrower_chat_lang";

interface ChatMessage {
  role: "USER" | "ASSISTANT";
  text: string;
}

interface ChatResponseDTO {
  bfSessionId: string;
  bfReply: string;
  bfStage: string;
  bfSuggestedReplies?: string[];
  bfSuggestions?: string[];
  bfInputPlaceholder?: string;
}

const THINKING_STEPS = [
  {
    title: "Reviewing your request",
    note: "Understanding the details you shared",
  },
  {
    title: "Processing your request",
    note: "Finding the most relevant next step",
  },
  {
    title: "Preparing your response",
    note: "Getting everything ready for you",
  },
];

function getUtmParam(): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.search);
  return params.get("utm") || params.get("utm_source") || "";
}

function resolveBrandName(utm: string): string {
  if (!utm || !utm.trim()) return "OxyJourneys";
  const clean = utm.trim();
  const lower = clean.toLowerCase();
  if (lower.includes("askoxy")) return "AskOxy.AI";
  if (lower.replace(/[\s_-]+/g, "").includes("tvradhakrishna")) return "TV Radhakrishna";
  if (lower.includes("oxyjourneys")) return "OxyJourneys";
  if (lower.includes("oxyloans")) return "OxyLoans";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function resolveBrandLogo(utm: string): string | null {
  const lower = utm.trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (!lower || lower.includes("oxyjourneys")) return OXYJOURNEYS_LOGO;
  if (lower.includes("tvradhakrishna")) return TV_RADHAKRISHNA_LOGO;
  if (lower.includes("askoxy")) return ASK_OXY_LOGO;
  return null;
}

interface LoanTypeItem {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  badge: string;
  prompt: string;
}

const LOAN_TYPES: LoanTypeItem[] = [
  {
    id: "study_abroad",
    name: "Study Abroad Loans",
    subtitle: "Higher education & global admissions",
    icon: "🎓",
    badge: "Up to ₹1 Cr",
    prompt: "I want 25 lakhs loan for study abroad",
  },
  {
    id: "unstoppable",
    name: "Unstoppable Loans",
    subtitle: "Instant personal loan for salaried",
    icon: "⚡",
    badge: "Fast Track",
    prompt: "I want an unstoppable loan for salaried personal expenses",
  },
  {
    id: "gold",
    name: "Gold Loans",
    subtitle: "Instant liquidity against gold jewelry",
    icon: "🪙",
    badge: "Low Interest",
    prompt: "I want a gold loan against jewelry",
  },
  {
    id: "builder",
    name: "Builder Loans",
    subtitle: "Real estate & construction funding",
    icon: "🏗️",
    badge: "Up to ₹5 Cr",
    prompt: "I need a builder / construction project loan",
  },
  {
    id: "farmer",
    name: "Bridge / Farmer Loans",
    subtitle: "Agriculture & bridge working capital",
    icon: "🌾",
    badge: "Flexible Terms",
    prompt: "I need a bridge / farmer working capital loan",
  },
  {
    id: "creator",
    name: "Content Creator Loans",
    subtitle: "Equipment, studio & creator finance",
    icon: "🎥",
    badge: "Creators",
    prompt: "I am a content creator looking for a business loan",
  },
];

function getWelcomeMessage(lang: Language, brand: string): string {
  switch (lang) {
    case "HI":
      return `स्वागत है! मैं ${brand} का AI असिस्टेंट हूँ, आपसे मिलकर खुशी हुई। हम चाहते हैं कि हर कर्ज़दार केवल वास्तविक ज़रूरत के अनुसार ही कर्ज़ ले — कृपया वह लोन राशि दर्ज करें जो आप लेना चाहते हैं, बाकी प्रक्रिया में मैं आपकी मदद करूँगा।`;
    case "TE":
      return `స్వాగతం! నేను ${brand} AI అసిస్టెంట్‌ని, మీరు ఇక్కడికి రావడం సంతోషంగా ఉంది. నిజమైన అవసరానికి మాత్రమే రుణం తీసుకోవాలని మేము ప్రోత్సహిస్తాము — దయచేసి మీకు కావలసిన లోన్ మొత్తాన్ని నమోదు చేయండి, మిగతా దశల్లో నేను సహాయం చేస్తాను.`;
    default:
      return `Welcome! I'm ${brand}'s AI assistant, and I'm glad you're here. We encourage every borrower to borrow only based on genuine need — please enter the loan amount you'd like to borrow, and I'll help you through the rest.`;
  }
}

function getLoanProductWelcomeMessage(lang: Language, brand: string, loan: LoanTypeItem): string {
  if (lang === "HI" || lang === "TE") return getWelcomeMessage(lang, brand);
  const guidance: Record<string, string> = {
    study_abroad: "I can help you explore funding for tuition, living costs, and other study-abroad expenses.",
    unstoppable: "I can help you explore personal funding designed for salaried borrowers.",
    gold: "I can help you explore funding against eligible gold assets.",
    builder: "I can help you explore funding for real-estate and construction needs.",
    bridge_farmer: "I can help you explore short-term agriculture and working-capital support.",
    creator: "I can help you explore equipment and business funding for content creators.",
  };
  return `Welcome to ${loan.name}. ${guidance[loan.id] || `I can help you explore this loan.`} Please enter the amount you would like to borrow, and I’ll guide you through the next step.`;
}

function getPlaceholderForStage(stage: string): string {
  switch (stage) {
    case "LOAN_PURPOSE":
      return "e.g., Study abroad, Unsecured salary loan, Business...";
    case "LOGIN_MOBILE":
      return "Enter 10-digit mobile number (e.g., 9849257032)";
    case "BORROWER_TYPE":
      return "e.g., Salaried, Student, Business owner...";
    case "OCCUPATION_DETAILS":
      return "Type your response about your work and income...";
    case "AWAITING_PAN":
      return "Upload PAN card photo/PDF — we read your name from it";
    case "AWAITING_AADHAAR":
      return "Upload or attach Aadhaar card photo/PDF...";
    case "AWAITING_INCOME_PROOF":
      return "Upload latest payslip (optional) or type here...";
    case "AWAITING_BANK_STATEMENT":
      return "Upload last 3-6 months bank statement PDF...";
    case "OFFER_CONSENT":
      return "Type your confirmation or questions...";
    case "SUBMITTED":
      return "Ask anything about your application...";
    case "LOAN_AMOUNT":
    default:
      return "e.g., I want 5 lakhs loan for study abroad";
  }
}

interface SavedChat {
  sessionId: string;
  stage: string;
  messages: ChatMessage[];
  visited: string[];
  savedAt: number;
  utm?: string;
  suggestedReplies?: string[];
}

type Language = "EN" | "TE" | "HI";
const LANGUAGE_OPTIONS: { key: Language; label: string }[] = [
  { key: "EN", label: "EN" },
  { key: "TE", label: "తెలుగు" },
  { key: "HI", label: "हिन्दी" },
];

const STAGES = [
  {
    key: "LOAN_AMOUNT",
    label: "Loan Amount",
    note: "How much you need",
    labelTe: "లోన్ మొత్తం",
    noteTe: "మీకు ఎంత కావాలి",
    labelHi: "लोन राशि",
    noteHi: "आपको कितना चाहिए",
  },
  {
    key: "LOAN_PURPOSE",
    label: "Purpose",
    note: "What it's for",
    labelTe: "ఉద్దేశ్యం",
    noteTe: "దేనికి కావాలి",
    labelHi: "उद्देश्य",
    noteHi: "किसलिए चाहिए",
  },
  {
    key: "LOGIN_MOBILE",
    label: "Mobile Number",
    note: "Get logged in",
    labelTe: "మొబైల్ నంబర్",
    noteTe: "లాగిన్ కోసం",
    labelHi: "मोबाइल नंबर",
    noteHi: "लॉगिन के लिए",
  },
  {
    key: "AWAITING_PAN",
    label: "PAN Card",
    note: "Your name is read from it",
    labelTe: "PAN కార్డ్",
    noteTe: "మీ పేరు దీని నుండి తీసుకుంటాం",
    labelHi: "PAN कार्ड",
    noteHi: "आपका नाम इसी से लिया जाता है",
  },
  {
    key: "BORROWER_TYPE",
    label: "Profile",
    note: "Salaried, student, business…",
    labelTe: "ప్రొఫైల్",
    noteTe: "ఉద్యోగి, విద్యార్థి, వ్యాపారం…",
    labelHi: "प्रोफ़ाइल",
    noteHi: "नौकरीपेशा, छात्र, व्यवसाय…",
  },
  {
    key: "OCCUPATION_DETAILS",
    label: "Work & Income",
    note: "About your work",
    labelTe: "పని & ఆదాయం",
    noteTe: "మీ పని వివరాలు",
    labelHi: "काम और आय",
    noteHi: "आपके काम की जानकारी",
  },
  {
    key: "AWAITING_AADHAAR",
    label: "Aadhaar Card",
    note: "Identity proof",
    labelTe: "ఆధార్ కార్డ్",
    noteTe: "గుర్తింపు రుజువు",
    labelHi: "आधार कार्ड",
    noteHi: "पहचान प्रमाण",
  },
  {
    key: "AWAITING_INCOME_PROOF",
    label: "Payslip",
    note: "Salaried borrowers only",
    labelTe: "పేస్లిప్",
    noteTe: "జీతం పొందేవారికి మాత్రమే",
    labelHi: "पेस्लिप",
    noteHi: "केवल नौकरीपेशा के लिए",
  },
  {
    key: "AWAITING_BANK_STATEMENT",
    label: "Bank Statement",
    note: "Recent statement",
    labelTe: "బ్యాంక్ స్టేట్‌మెంట్",
    noteTe: "ఇటీవలి స్టేట్‌మెంట్",
    labelHi: "बैंक स्टेटमेंट",
    noteHi: "हाल का स्टेटमेंट",
  },
  {
    key: "OFFER_CONSENT",
    label: "Review & Offer",
    note: "Income, spending & offer",
    labelTe: "సమీక్ష & ఆఫర్",
    noteTe: "ఆదాయం, ఖర్చులు & ఆఫర్",
    labelHi: "समीक्षा और ऑफ़र",
    noteHi: "आय, खर्च और ऑफ़र",
  },
  {
    key: "SUBMITTED",
    label: "Submitted",
    note: "Sent to our lenders",
    labelTe: "సమర్పించబడింది",
    noteTe: "మా రుణదాతలకు పంపబడింది",
    labelHi: "जमा हो गया",
    noteHi: "हमारे लेंडर्स को भेजा गया",
  },
] as const;

const CLOSED_STAGES = ["DECLINED"];

const SPEECH_LANG: Record<Language, string> = {
  EN: "en-IN",
  TE: "te-IN",
  HI: "hi-IN",
};

const UI_TEXT: Record<
  Language,
  {
    placeholder: string;
    closedPlaceholder: string;
    disclaimer: string;
    loginTitle: string;
    loginBody: string;
    closedTitle: string;
    closedBody: string;
    newApplication: string;
    assistantNote: string;
    verifying: string;
    processing: string;
    caseRef: string;
    dismiss: string;
    notRequired: string;
    connectionIssue: string;
    newAppConfirm: string;
    newAppTitle: string;
    cancel: string;
    startNew: string;
    speechUnsupported: string;
    errNetwork: string;
    errSession: string;
    errNotFound: string;
    errTooLarge: string;
    errGeneric: string;
    errEmpty: string;
    errInvalid: string;
    fileTooBig: (names: string, many: boolean) => string;
    maxFiles: (n: number) => string;
  }
> = {
  EN: {
    placeholder: "Type your reply…",
    closedPlaceholder: "Changed your mind? You can still reply here.",
    disclaimer:
      "Responses may contain mistakes. Please verify important financial information.",
    loginTitle: "Application registered",
    loginBody:
      "Your application has been sent to our lending partners. Our team will contact you on your registered mobile number with the next steps.",
    closedTitle: "Application closed",
    closedBody:
      "This application isn't continuing. If you changed your mind, reply here — or start a new one anytime.",
    newApplication: "Start new application",
    assistantNote: "Assistant note",
    verifying: "Verifying documents…",
    processing: "Processing your input…",
    caseRef: "Case reference",
    dismiss: "Dismiss",
    notRequired: "Not required for your profile",
    connectionIssue: "Connection issue",
    newAppConfirm:
      "Start a new application? Your current chat will be cleared from this screen.",
    newAppTitle: "Start a new application?",
    cancel: "Cancel",
    startNew: "Start new",
    speechUnsupported: "Speech recognition is not supported in this browser.",
    errNetwork:
      "We are experiencing a temporary network issue. Please check your internet connection or try again shortly.",
    errSession:
      "Session validation failed. Please refresh the page to start a new chat.",
    errNotFound:
      "The requested chat service could not be found. Please try again later.",
    errTooLarge:
      "That file is too large. Please upload a file under 10 MB — a smaller PDF or a photo works.",
    errGeneric:
      "We are currently facing an issue processing your request. Please try again in a few moments.",
    errEmpty: "The server responded with an empty response.",
    errInvalid:
      "Received an invalid response from the server. Please try again shortly.",
    fileTooBig: (names, many) =>
      `${names} ${many ? "are" : "is"} over the 10 MB limit — please upload a smaller PDF or photo.`,
    maxFiles: (n) => `You can attach up to ${n} files at a time.`,
  },
  TE: {
    placeholder: "మీ సమాధానం టైప్ చేయండి…",
    closedPlaceholder: "మనసు మార్చుకున్నారా? మీరు ఇక్కడే సమాధానం ఇవ్వవచ్చు.",
    disclaimer:
      "ప్రతిస్పందనలలో పొరపాట్లు ఉండవచ్చు. ముఖ్యమైన ఆర్థిక సమాచారాన్ని దయచేసి ధృవీకరించండి.",
    loginTitle: "దరఖాస్తు నమోదైంది",
    loginBody:
      "మీ దరఖాస్తు మా రుణ భాగస్వాములకు పంపబడింది. తదుపరి దశల కోసం మా బృందం మీ నమోదిత మొబైల్ నంబర్‌కు సంప్రదిస్తుంది.",
    closedTitle: "దరఖాస్తు మూసివేయబడింది",
    closedBody:
      "ఈ దరఖాస్తు కొనసాగడం లేదు. మనసు మార్చుకుంటే ఇక్కడే సమాధానం ఇవ్వండి — లేదా కొత్త దరఖాస్తు ప్రారంభించండి.",
    newApplication: "కొత్త దరఖాస్తు ప్రారంభించండి",
    assistantNote: "అసిస్టెంట్ సందేశం",
    verifying: "పత్రాలను ధృవీకరిస్తున్నాము…",
    processing: "మీ సమాధానాన్ని పరిశీలిస్తున్నాము…",
    caseRef: "కేసు సూచిక",
    dismiss: "మూసివేయి",
    notRequired: "మీ ప్రొఫైల్‌కు అవసరం లేదు",
    connectionIssue: "కనెక్షన్ సమస్య",
    newAppConfirm:
      "కొత్త దరఖాస్తు ప్రారంభించాలా? ప్రస్తుత చాట్ ఈ స్క్రీన్ నుండి తొలగించబడుతుంది.",
    newAppTitle: "కొత్త దరఖాస్తు ప్రారంభించాలా?",
    cancel: "రద్దు చేయి",
    startNew: "కొత్తది ప్రారంభించు",
    speechUnsupported: "ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్‌కు మద్దతు లేదు.",
    errNetwork:
      "తాత్కాలిక నెట్‌వర్క్ సమస్య ఉంది. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్ చూసుకుని మళ్లీ ప్రయత్నించండి.",
    errSession:
      "సెషన్ ధృవీకరణ విఫలమైంది. కొత్త చాట్ ప్రారంభించడానికి పేజీని రిఫ్రెష్ చేయండి.",
    errNotFound:
      "చాట్ సేవ కనుగొనబడలేదు. దయచేసి కొద్దిసేపటి తర్వాత ప్రయత్నించండి.",
    errTooLarge:
      "ఆ ఫైల్ చాలా పెద్దది. దయచేసి 10 MB కంటే తక్కువ ఫైల్ అప్‌లోడ్ చేయండి — చిన్న PDF లేదా ఫోటో సరిపోతుంది.",
    errGeneric:
      "మీ అభ్యర్థనను ప్రాసెస్ చేయడంలో సమస్య ఎదురైంది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
    errEmpty: "సర్వర్ నుండి ఖాళీ స్పందన వచ్చింది.",
    errInvalid:
      "సర్వర్ నుండి చెల్లని స్పందన వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి.",
    fileTooBig: (names, many) =>
      `${names} 10 MB పరిమితి దాటింది${many ? "ని" : ""} — దయచేసి చిన్న PDF లేదా ఫోటో అప్‌లోడ్ చేయండి.`,
    maxFiles: (n) => `ఒకేసారి గరిష్టంగా ${n} ఫైళ్లు జతచేయవచ్చు.`,
  },
  HI: {
    placeholder: "अपना जवाब लिखें…",
    closedPlaceholder: "मन बदल गया? आप यहीं जवाब दे सकते हैं।",
    disclaimer:
      "उत्तरों में गलतियाँ हो सकती हैं। कृपया महत्वपूर्ण वित्तीय जानकारी की पुष्टि कर लें।",
    loginTitle: "आवेदन दर्ज हो गया",
    loginBody:
      "आपका आवेदन हमारे लेंडिंग पार्टनर्स को भेज दिया गया है। अगले चरणों के लिए हमारी टीम आपके पंजीकृत मोबाइल नंबर पर संपर्क करेगी।",
    closedTitle: "आवेदन बंद हो गया",
    closedBody:
      "यह आवेदन आगे नहीं बढ़ रहा है। मन बदला हो तो यहीं जवाब दें — या कभी भी नया आवेदन शुरू करें।",
    newApplication: "नया आवेदन शुरू करें",
    assistantNote: "असिस्टेंट संदेश",
    verifying: "दस्तावेज़ जाँचे जा रहे हैं…",
    processing: "आपका जवाब प्रोसेस हो रहा है…",
    caseRef: "केस संदर्भ",
    dismiss: "बंद करें",
    notRequired: "आपकी प्रोफ़ाइल के लिए ज़रूरी नहीं",
    connectionIssue: "कनेक्शन समस्या",
    newAppConfirm:
      "क्या नया आवेदन शुरू करें? आपकी मौजूदा चैट इस स्क्रीन से हट जाएगी।",
    newAppTitle: "नया आवेदन शुरू करें?",
    cancel: "रद्द करें",
    startNew: "नया शुरू करें",
    speechUnsupported: "इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है।",
    errNetwork:
      "अस्थायी नेटवर्क समस्या है। कृपया अपना इंटरनेट कनेक्शन जाँचें या थोड़ी देर बाद फिर कोशिश करें।",
    errSession:
      "सेशन सत्यापन विफल रहा। नई चैट शुरू करने के लिए पेज रीफ़्रेश करें।",
    errNotFound: "चैट सेवा नहीं मिली। कृपया बाद में कोशिश करें।",
    errTooLarge:
      "यह फ़ाइल बहुत बड़ी है। कृपया 10 MB से छोटी फ़ाइल अपलोड करें — छोटा PDF या फ़ोटो चलेगा।",
    errGeneric:
      "आपका अनुरोध प्रोसेस करने में समस्या आ रही है। कृपया कुछ देर बाद फिर कोशिश करें।",
    errEmpty: "सर्वर से खाली जवाब मिला।",
    errInvalid: "सर्वर से अमान्य जवाब मिला। कृपया फिर कोशिश करें।",
    fileTooBig: (names, many) =>
      `${names} 10 MB की सीमा से बड़ी ${many ? "हैं" : "है"} — कृपया छोटा PDF या फ़ोटो अपलोड करें।`,
    maxFiles: (n) => `एक बार में अधिकतम ${n} फ़ाइलें जोड़ सकते हैं।`,
  },
};

// The backend no longer has a name step (the name is read from the PAN card); old chats saved on it continue at the PAN step.
function normalizeStage(stage: string | null | undefined): string {
  if (!stage) return "LOAN_AMOUNT";
  return stage === "BORROWER_NAME" ? "AWAITING_PAN" : stage;
}

function stageIndex(stage: string): number {
  const i = STAGES.findIndex((s) => s.key === stage);
  return i === -1 ? STAGES.length : i; // unknown stage -> treat as "past the tracked list"
}

function loadSavedChat(currentUtm?: string): SavedChat | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedChat;
    if (
      !saved.sessionId ||
      !Array.isArray(saved.messages) ||
      Date.now() - saved.savedAt > STORAGE_MAX_AGE_MS
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (
      saved.utm !== undefined &&
      currentUtm !== undefined &&
      saved.utm !== currentUtm
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return saved;
  } catch {
    return null; // storage unavailable (private mode etc.) — just start fresh
  }
}

const borrowerMarkdownComponents = {
  a: ({ href, children, ...props }: any) => (
    <a
      {...props}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  ),
};

async function callApi<T>(
  url: string,
  options: RequestInit = {},
  lang: Language = "EN",
): Promise<T> {
  const t = UI_TEXT[lang];
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers: { Accept: "application/json", ...(options.headers || {}) },
    });
  } catch (err) {
    console.error("Network/CORS error calling", url, err);
    throw new Error(t.errNetwork);
  }

  const raw = await res.text();

  if (!res.ok) {
    console.error(`API ${url} returned ${res.status}:`, raw);
    if (res.status === 401 || res.status === 403) {
      throw new Error(t.errSession);
    } else if (res.status === 404) {
      throw new Error(t.errNotFound);
    } else if (res.status === 413) {
      throw new Error(t.errTooLarge);
    } else {
      throw new Error(t.errGeneric);
    }
  }
  if (!raw) throw new Error(t.errEmpty);

  try {
    return JSON.parse(raw) as T;
  } catch {
    console.error(`API ${url} returned non-JSON body:`, raw);
    throw new Error(t.errInvalid);
  }
}

function FilePreviewThumbnail({ file }: { file: File }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  if (previewUrl) {
    return (
      <img
        src={previewUrl}
        alt={file.name}
        className="w-10 h-10 object-cover rounded border border-[#ddd2b8] shrink-0"
      />
    );
  }

  const isPdf =
    file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
  const isDoc =
    file.name.toLowerCase().endsWith(".doc") ||
    file.name.toLowerCase().endsWith(".docx");

  return (
    <div
      className="w-10 h-10 rounded flex items-center justify-center text-[10px] font-bold text-white uppercase tracking-wider shrink-0"
      style={{ background: isPdf ? "#e1523f" : isDoc ? "#4682b4" : "#a9824f" }}
    >
      {isPdf ? "PDF" : isDoc ? "DOC" : "FILE"}
    </div>
  );
}

export default function SalariedBorrowerChatPage() {
  const { language: appLanguage, setLanguage: setAppLanguage } = useLanguage();
  const utm = getUtmParam();
  const brandName = resolveBrandName(utm);
  const brandLogo = resolveBrandLogo(utm);
  const normalizedUtm = utm.trim().toLowerCase().replace(/[\s_-]+/g, "");
  const isTvRadhakrishnaBrand = normalizedUtm.includes("tvradhakrishna");
  const isAskOxyBrand = normalizedUtm.includes("askoxy");

  // Restore the previous chat from this browser, if there is one matching the current brand / utm.
  const [saved] = useState<SavedChat | null>(() => loadSavedChat(utm));

  const [sessionId, setSessionId] = useState<string | null>(
    saved?.sessionId ?? null,
  );
  const [stage, setStage] = useState<string>(normalizeStage(saved?.stage));
  const [language, setLanguage] = useState<Language>(() => appLanguage === "en" ? "EN" : "TE");
  useEffect(() => {
    const target = language === "TE" ? "te" : "en";
    if (appLanguage !== target) setAppLanguage(target);
  }, [language, appLanguage, setAppLanguage]);
  const languageRef = useRef<Language>(language);

  const [suggestedReplies, setSuggestedReplies] = useState<string[]>(
    () => saved?.suggestedReplies ?? [],
  );
  const [inputPlaceholder, setInputPlaceholder] = useState<string>(() =>
    getPlaceholderForStage(normalizeStage(saved?.stage)),
  );

  // Initial welcome message customized with current brand name
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (saved && saved.messages.length > 0) {
      if (
        saved.messages.length === 1 &&
        saved.messages[0].role === "ASSISTANT"
      ) {
        return [
          { role: "ASSISTANT", text: getWelcomeMessage(language, brandName) },
        ];
      }
      return saved.messages;
    }
    return [
      { role: "ASSISTANT", text: getWelcomeMessage(language, brandName) },
    ];
  });
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  // Every stage the application has been in. The payslip step is "skipped" if the application moved past it without ever
  // stopping there (non-salaried borrowers, or documents the backend already had) — this stays correct even when the
  // backend jumps several steps at once or goes back a step (e.g. after a document shows a different name than the PAN card).
  const visitedRef = useRef<Set<string>>(
    new Set(saved?.visited ?? ["LOAN_AMOUNT"]),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const ui = UI_TEXT[language];
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Authentication & Session History
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("userId");
    }
    return null;
  });
  const [userMobile, setUserMobile] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("userMobile") || localStorage.getItem("mobileNumber");
    }
    return null;
  });
  const [userHistory, setUserHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [sidebarView, setSidebarView] = useState<"loans" | "history">("loans");
  const [sidebarSearch, setSidebarSearch] = useState<string>("");
  const [selectedLoanId, setSelectedLoanId] = useState<string>("study_abroad");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const borrowerSidebar = useResizableSidebar({
    storageKey: `oxyBorrowerSidebarWidth:${normalizedUtm || "oxyjourneys"}`,
    initialWidth: isTvRadhakrishnaBrand ? 310 : 320,
    minWidth: isTvRadhakrishnaBrand ? 260 : 270,
    maxWidth: 420,
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  useEffect(() => {
    const selectedLoan = LOAN_TYPES.find((loan) => loan.id === selectedLoanId);
    if (!selectedLoan) return;
    setMessages((previous) =>
      previous.length === 1 && previous[0].role === "ASSISTANT"
        ? [{ role: "ASSISTANT", text: getLoanProductWelcomeMessage(language, brandName, selectedLoan) }]
        : previous,
    );
  }, [selectedLoanId, language, brandName, sessionId]);

  useEffect(() => {
    if (!sending || uploading) {
      setThinkingStep(0);
      return;
    }

    setThinkingStep(0);
    const intervalId = window.setInterval(() => {
      setThinkingStep((current) => (current + 1) % THINKING_STEPS.length);
    }, 1800);

    return () => window.clearInterval(intervalId);
  }, [sending, uploading]);

  const validHistory = userHistory.filter(
    (item: any) =>
      item.bfRequestedLoanAmount != null ||
      (item.bfLoanPurpose && item.bfLoanPurpose.trim().length > 0) ||
      (item.bfBorrowerName && item.bfBorrowerName.trim().length > 0) ||
      (item.bfPhoneNumber && item.bfPhoneNumber.trim().length > 0) ||
      (item.bfStage && item.bfStage !== "LOAN_AMOUNT")
  );

  const fetchUserHistory = async (uid: string) => {
    if (!uid) return;
    setLoadingHistory(true);
    try {
      const res = await fetch(`${BASE_URL}/vibecode-service/borrower/user-sessions/${encodeURIComponent(uid)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setUserHistory(data);
        }
      }
    } catch (err) {
      console.error("Failed to load user history", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleLoginSuccess = async (auth: {
    userId: string;
    userMobile: string;
    accessToken?: string | null;
  }) => {
    setUserId(auth.userId);
    setUserMobile(auth.userMobile);
    setShowLoginModal(false);

    if (sessionIdRef.current) {
      try {
        await fetch(`${BASE_URL}/vibecode-service/borrower/link-user`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            sessionId: sessionIdRef.current,
            userId: auth.userId,
            mobileNumber: auth.userMobile || "",
          }),
        });
      } catch (e) {
        console.warn("Failed to link user to current session", e);
      }
    }

    await fetchUserHistory(auth.userId);
    await ensureSession();
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("userId");
      localStorage.removeItem("userMobile");
      localStorage.removeItem("mobileNumber");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
    } catch {}
    setUserId(null);
    setUserMobile(null);
    setUserHistory([]);
    setShowLoginModal(true);
  };

  const loadPastSession = async (pastSessionId: string) => {
    try {
      const res = await fetch(`${BASE_URL}/vibecode-service/borrower/history/${pastSessionId}`);
      if (res.ok) {
        const data = await res.json();
        sessionIdRef.current = pastSessionId;
        setSessionId(pastSessionId);
        if (data.session) {
          updateStage(data.session.bfStage || "LOAN_AMOUNT");
        }
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages(
            data.messages.map((m: any) => ({
              role: m.bfRole === "ASSISTANT" ? "ASSISTANT" : "USER",
              text: m.bfContent || "",
            }))
          );
        }
        const pastSuggestions = data.bfSuggestedReplies || data.bfSuggestions || [];
        setSuggestedReplies(pastSuggestions);
        setShowHistoryModal(false);
        setMobileSidebarOpen(false);
      }
    } catch (e) {
      console.error("Failed to load past session", e);
    }
  };

  useEffect(() => {
    const storedUserId = typeof window !== "undefined" ? localStorage.getItem("userId") : null;
    const storedMobile = typeof window !== "undefined" ? (localStorage.getItem("userMobile") || localStorage.getItem("mobileNumber")) : null;
    if (storedMobile) {
      setUserMobile(storedMobile);
    }
    if (!storedUserId) {
      setShowLoginModal(true);
    } else {
      setUserId(storedUserId);
      fetchUserHistory(storedUserId);
      // Fetch session & prefilled suggestion messages directly from the API
      ensureSession();
    }
  }, []);

  const sessionIdRef = useRef<string | null>(saved?.sessionId ?? null);
  const startPromiseRef = useRef<Promise<string> | null>(null);

  const ensureSession = async (): Promise<string> => {
    if (sessionIdRef.current && messages.length > 1 && suggestedReplies.length > 0) {
      return sessionIdRef.current;
    }

    if (!startPromiseRef.current) {
      const utmVal = getUtmParam();
      const utmQuery = utmVal ? `&utm=${encodeURIComponent(utmVal)}` : "";
      const storedUid = typeof window !== "undefined" ? localStorage.getItem("userId") : null;
      const userQuery = storedUid ? `&userId=${encodeURIComponent(storedUid)}` : "";
      const storedMobile = typeof window !== "undefined" ? (localStorage.getItem("userMobile") || localStorage.getItem("mobileNumber")) : null;
      const mobileQuery = storedMobile ? `&mobileNumber=${encodeURIComponent(storedMobile)}` : "";
      startPromiseRef.current = callApi<ChatResponseDTO>(
        `${BASE_URL}/vibecode-service/borrower/start?bfLanguage=${languageRef.current}${utmQuery}${userQuery}${mobileQuery}`,
        { method: "POST" },
        languageRef.current,
      )
        .then((data) => {
          sessionIdRef.current = data.bfSessionId;
          setSessionId(data.bfSessionId);
          updateStage(data.bfStage);
          const replies = data.bfSuggestedReplies || data.bfSuggestions || [];
          setSuggestedReplies(replies);
          if (data.bfReply) {
            setMessages([{ role: "ASSISTANT", text: data.bfReply }]);
          }
          if (data.bfInputPlaceholder) {
            setInputPlaceholder(data.bfInputPlaceholder);
          } else {
            setInputPlaceholder(getPlaceholderForStage(normalizeStage(data.bfStage)));
          }
          return data.bfSessionId;
        })
        .catch((err) => {
          startPromiseRef.current = null; // allow retry on next send
          throw err;
        });
    }
    return startPromiseRef.current;
  };

  const updateStage = (nextStage: string) => {
    const next = normalizeStage(nextStage);
    visitedRef.current.add(next);
    setStage(next);
  };

  const resetChat = () => {
    sessionIdRef.current = null;
    startPromiseRef.current = null;
    visitedRef.current = new Set(["LOAN_AMOUNT"]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setSessionId(null);
    setStage("LOAN_AMOUNT");
    setMessages([
      {
        role: "ASSISTANT",
        text: getWelcomeMessage(languageRef.current, brandName),
      },
    ]);
    setSuggestedReplies([]);
    setInputPlaceholder(getPlaceholderForStage("LOAN_AMOUNT"));
    setInputValue("");
    setPendingFiles([]);
    setConnectionError(null);
    setFileError(null);
    setSidebarView("loans");
    // Automatically re-initialize fresh session from API with suggestion chips
    setTimeout(() => {
      ensureSession();
    }, 0);
  };

  // Esc closes the new-application dialog.
  useEffect(() => {
    if (!showNewChatDialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowNewChatDialog(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showNewChatDialog]);

  // Keep the chosen language for the next visit, and use it for the welcome message while the chat has not started yet.
  useEffect(() => {
    languageRef.current = language;
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      /* ignore */
    }
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === "ASSISTANT"
        ? [{ role: "ASSISTANT", text: getWelcomeMessage(language, brandName) }]
        : prev,
    );
    if (recognitionRef.current)
      recognitionRef.current.lang = SPEECH_LANG[language];
  }, [language]);

  // Remember the conversation in this browser.
  useEffect(() => {
    if (!sessionId) return;
    try {
      const payload: SavedChat = {
        sessionId,
        stage,
        messages,
        visited: Array.from(visitedRef.current),
        savedAt: Date.now(),
        utm,
        suggestedReplies,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* storage full or unavailable — the chat still works, it just won't survive a refresh */
    }
  }, [sessionId, stage, messages, utm, suggestedReplies]);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = SPEECH_LANG[languageRef.current];

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue((prev) => (prev ? prev + " " + transcript : transcript));
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(UI_TEXT[languageRef.current].speechUnsupported);
      return;
    }
    if (isListening) recognitionRef.current.stop();
    else recognitionRef.current.start();
  };

  useEffect(() => {
    if (scrollRef.current)
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, stage]);

  // DECLINED shows the "closed" card, but the borrower can still reply (the backend takes them back to the offer if they
  // say they accept after all), so the input stays enabled.
  const isClosed = CLOSED_STAGES.includes(stage);
  const isSubmitted = stage === "SUBMITTED";

  const handleSend = async () => {
    const text = inputValue.trim();
    if ((!text && pendingFiles.length === 0) || sending || uploading) return;

    const storedUid = typeof window !== "undefined" ? localStorage.getItem("userId") : null;
    if (!storedUid) {
      setShowLoginModal(true);
      return;
    }

    const filesToSend = [...pendingFiles];

    setMessages((prev) => [
      ...prev,
      ...filesToSend.map((file) => ({
        role: "USER" as const,
        text: `Attached: ${file.name}`,
      })),
      ...(text ? [{ role: "USER" as const, text }] : []),
    ]);

    setInputValue("");
    setPendingFiles([]);
    resetTextareaHeight();
    setConnectionError(null);
    setFileError(null);

    const isUpload = filesToSend.length > 0;
    isUpload ? setUploading(true) : setSending(true);

    try {
      const sid = await ensureSession();

      const formData = new FormData();
      if (text) formData.append("bfMessage", text);
      formData.append("bfLanguage", languageRef.current);
      const activeMobile = userMobile || (typeof window !== "undefined" ? (localStorage.getItem("userMobile") || localStorage.getItem("mobileNumber")) : null);
      if (activeMobile) formData.append("mobileNumber", activeMobile);
      filesToSend.forEach((file) => formData.append("files", file));

      const data = await callApi<ChatResponseDTO>(
        `${BASE_URL}/vibecode-service/borrower/chat?bfSessionId=${encodeURIComponent(sid)}`,
        { method: "POST", body: formData },
        languageRef.current,
      );

      updateStage(data.bfStage);
      setMessages((prev) => [
        ...prev,
        { role: "ASSISTANT", text: data.bfReply },
      ]);
      const replies = data.bfSuggestedReplies || data.bfSuggestions || [];
      setSuggestedReplies(replies);
      if (data.bfInputPlaceholder) {
        setInputPlaceholder(data.bfInputPlaceholder);
      } else {
        setInputPlaceholder(getPlaceholderForStage(normalizeStage(data.bfStage)));
      }
    } catch (err) {
      const errMsg =
        (err as Error).message || UI_TEXT[languageRef.current].errGeneric;
      setConnectionError(errMsg);
      setMessages((prev) => [...prev, { role: "ASSISTANT", text: errMsg }]);
      // Nothing reached the assistant, so give the borrower their message and files back to resend.
      if (filesToSend.length > 0) setPendingFiles(filesToSend);
      if (text) setInputValue(text);
    } finally {
      setSending(false);
      setUploading(false);
    }
  };

  const handlePillClick = (pill: string) => {
    if (sending || uploading) return; // chips stay usable after submission — the borrower can keep asking questions
    setInputValue(pill);
    if (textareaRef.current) {
      textareaRef.current.focus();
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = "auto";
          textareaRef.current.style.height =
            Math.min(textareaRef.current.scrollHeight, 160) + "px";
        }
      }, 0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileClick = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;
    const filesArray = Array.from(selectedFiles);
    if (fileInputRef.current) fileInputRef.current.value = "";

    // Same limits as the backend, with a specific message instead of a generic upload failure
    const tooBig = filesArray.filter((f) => f.size > MAX_FILE_BYTES);
    let accepted = filesArray.filter((f) => f.size <= MAX_FILE_BYTES);
    const problems: string[] = [];
    if (tooBig.length > 0) {
      problems.push(
        ui.fileTooBig(
          tooBig.map((f) => `"${f.name}"`).join(", "),
          tooBig.length !== 1,
        ),
      );
    }
    const room = MAX_FILES_PER_UPLOAD - pendingFiles.length;
    if (accepted.length > room) {
      problems.push(ui.maxFiles(MAX_FILES_PER_UPLOAD));
      accepted = accepted.slice(0, Math.max(room, 0));
    }
    setFileError(problems.length > 0 ? problems.join(" ") : null);
    if (accepted.length > 0) setPendingFiles((prev) => [...prev, ...accepted]);
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const resetTextareaHeight = () => {
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const currentStageIndex = stageIndex(stage);
  const knownStage = STAGES.find((s) => s.key === stage);
  const inputDisabled = sending || uploading;
  const payslipIndex = stageIndex("AWAITING_INCOME_PROOF");
  const payslipSkipped =
    !visitedRef.current.has("AWAITING_INCOME_PROOF") &&
    currentStageIndex > payslipIndex;
  const bannerText = connectionError || fileError;

  // Per-step display state: done / active / skipped / pending
  const stepState = (key: string, i: number) => {
    if (key === "AWAITING_INCOME_PROOF" && payslipSkipped) return "skipped";
    if (key === "SUBMITTED" && isSubmitted) return "done";
    if (i < currentStageIndex) return "done";
    if (i === currentStageIndex) return "active";
    return "pending";
  };

  const stageLabel = (s: (typeof STAGES)[number]) =>
    language === "TE" ? s.labelTe : language === "HI" ? s.labelHi : s.label;
  const stageNote = (s: (typeof STAGES)[number]) =>
    language === "TE" ? s.noteTe : language === "HI" ? s.noteHi : s.note;
  const headerLabel = connectionError
    ? ui.connectionIssue
    : isClosed
      ? ui.closedTitle
      : knownStage
        ? stageLabel(knownStage)
        : stage;

  return (
    <div
      className={`bf-borrower-app ${isTvRadhakrishnaBrand ? "is-tv-radhakrishna" : ""} flex h-screen h-[100dvh] w-full overflow-hidden ${borrowerSidebar.isResizing ? "is-sidebar-resizing" : ""}`}
      style={{
        background: "#f4f5f7",
        fontFamily: "'Inter', system-ui, sans-serif",
        "--bf-sidebar-width": `${borrowerSidebar.width}px`,
      } as React.CSSProperties}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        .bf-serif { font-family: 'Fraunces', serif; }
        .bf-label { font-family: 'Inter', sans-serif; letter-spacing: 0.05em; text-transform: uppercase; }
        .bf-mono { font-family: 'JetBrains Mono', monospace; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

        /* Keep the borrower flow visually native to the Life Journey / Professions dashboard. */
        .bf-borrower-app {
          background:
            radial-gradient(circle at 32% 0%, rgba(1,84,245,.10), transparent 26%),
            radial-gradient(circle at 94% 20%, rgba(124,58,237,.08), transparent 25%),
            linear-gradient(180deg, #fbfcff 0%, #f7f9fc 100%) !important;
          color: #1e293b;
          font-family: "Manrope", "Inter", "Segoe UI", Arial, sans-serif !important;
        }
        .bf-borrower-app #borrower-sidebar {
          width: 280px !important;
          padding: 10px 14px 14px !important;
          border-right-color: #e8ecf3 !important;
          box-shadow: 8px 0 30px rgba(31, 41, 85, .055) !important;
          border-radius: 0 !important;
          background: radial-gradient(ellipse at 0% 0%, rgba(99,102,241,.12), transparent 35%), radial-gradient(ellipse at 100% 54%, rgba(14,165,233,.06), transparent 30%), linear-gradient(180deg,#ffffff 0%,#f9faff 100%) !important;
        }
        .bf-borrower-app #borrower-sidebar.bf-sidebar-collapsed { width: 58px !important; padding: 10px 6px !important; }
        .bf-borrower-app #borrower-sidebar:not(.bf-sidebar-collapsed) { width: var(--bf-sidebar-width, 280px) !important; padding: 10px 14px 14px !important; }
        .bf-borrower-app #borrower-sidebar img { height: 34px !important; max-width: 166px !important; }
        .bf-borrower-app.is-tv-radhakrishna #borrower-sidebar:not(.bf-sidebar-collapsed) {
          width: clamp(260px, var(--bf-sidebar-width, 310px), 34vw) !important;
        }
        .bf-borrower-app #borrower-sidebar .bf-brand-slot {
          flex: 1 1 auto;
          min-width: 0;
          overflow: visible;
        }
        .bf-borrower-app #borrower-sidebar .bf-sidebar-brand-header { min-height: 48px; margin: 0 -2px 2px; padding: 0 2px 10px !important; border-bottom: 1px solid rgba(224,228,242,.9); }
        .bf-borrower-app #borrower-sidebar .bf-brand-slot img { filter: drop-shadow(0 3px 8px rgba(53,75,145,.08)); }
        .bf-borrower-app.is-tv-radhakrishna #borrower-sidebar img.bf-brand-logo--tv {
          width: min(100%, 225px) !important;
          height: auto !important;
          max-width: 225px !important;
          min-height: 46px;
          object-fit: contain !important;
        }
        .bf-borrower-app.is-tv-radhakrishna .bf-mobile-brand-logo {
          width: min(210px, calc(100vw - 108px)) !important;
          height: auto !important;
          max-width: none !important;
        }
        .bf-borrower-app .bf-sidebar-search-input { height: 44px !important; padding-left: 40px !important; border: 1px solid transparent !important; border-radius: 999px !important; background: linear-gradient(#f5f6fb,#f5f6fb) padding-box, linear-gradient(105deg,#c4b5fd,#bfdbfe,#99f6e4) border-box !important; color: #1e293b !important; font-family: "Manrope", "Inter", sans-serif !important; font-size: 13px !important; font-weight: 550 !important; box-shadow: 0 4px 12px rgba(52,64,128,.045) !important; transition: box-shadow .2s ease, background .2s ease !important; }
        .bf-borrower-app .bf-sidebar-search-input:focus { border-color: transparent !important; background: linear-gradient(#ffffff,#ffffff) padding-box, linear-gradient(105deg,#4f46e5,#a855f7,#14b8a6) border-box !important; box-shadow: 0 0 0 4px rgba(79,70,229,.10),0 8px 20px rgba(79,70,229,.08) !important; }
        .bf-borrower-app .bf-sidebar-tabs { gap: 8px !important; margin: 12px 0 10px !important; padding: 4px; border: 1px solid rgba(224,228,242,.9); border-radius: 18px; background: rgba(255,255,255,.7); box-shadow: inset 0 1px 0 rgba(255,255,255,.9); }
        .bf-borrower-app .bf-sidebar-tab { min-height: 48px !important; border: 0 !important; border-radius: 999px !important; background: #f3f5fa !important; color: #1e293b !important; font-family: "Manrope", "Inter", sans-serif !important; font-size: 13px !important; font-weight: 700 !important; box-shadow: none !important; }
        .bf-borrower-app .bf-sidebar-tab:hover { background: #e8ecf6 !important; }
        .bf-borrower-app .bf-sidebar-tab.bg-\[\#4338ca\] { background: linear-gradient(135deg,#4f46e5,#5b45e0) !important; color: #ffffff !important; box-shadow: 0 8px 18px -8px rgba(67,56,202,.55) !important; }
        .bf-borrower-app .bf-sidebar-new { min-height: 40px !important; margin-bottom: 10px !important; border: 1px solid #d9dffc !important; border-radius: 999px !important; background: #f7f7ff !important; color: #4f46e5 !important; font-family: "Manrope", "Inter", sans-serif !important; font-size: 12.5px !important; font-weight: 700 !important; box-shadow: none !important; }
        .bf-borrower-app .bf-sidebar-new:hover { background: #efefff !important; border-color: #c9c0f5 !important; }
        .bf-borrower-app #borrower-sidebar .text-slate-400 { color: #64748b !important; }
        .bf-borrower-app #borrower-sidebar .text-slate-700, .bf-borrower-app #borrower-sidebar .text-slate-800 { color: #1e293b !important; }
        .bf-borrower-app #borrower-sidebar .text-indigo-600, .bf-borrower-app #borrower-sidebar .text-indigo-700 { color: #4f46e5 !important; }
        @media (max-width: 767px) { .bf-borrower-app #borrower-sidebar:not(.bf-sidebar-collapsed) { width: min(88vw,325px) !important; padding: 10px 14px 14px !important; } }
        @media (max-width: 767px) { .bf-borrower-app.is-tv-radhakrishna #borrower-sidebar:not(.bf-sidebar-collapsed) { width: min(92vw,340px) !important; } }
        .bf-borrower-app .bf-sidebar-resizer { position: absolute; z-index: 80; top: 0; right: 0; display: block; width: 8px; height: 100%; padding: 0; border: 0; background: transparent; cursor: col-resize; touch-action: none; }
        .bf-borrower-app .bf-sidebar-resizer::after { content: ""; position: absolute; top: 50%; right: 2px; width: 3px; height: 52px; border-radius: 999px; background: #c8cfe0; opacity: 0; transform: translateY(-50%); transition: opacity .18s ease, background .18s ease; }
        .bf-borrower-app .bf-sidebar-resizer:hover::after, .bf-borrower-app .bf-sidebar-resizer:focus-visible::after, .bf-borrower-app.is-sidebar-resizing .bf-sidebar-resizer::after { opacity: 1; background: #7662e8; }
        .bf-borrower-app.is-sidebar-resizing, .bf-borrower-app.is-sidebar-resizing * { cursor: col-resize !important; user-select: none !important; }
        .bf-borrower-app.is-sidebar-resizing #borrower-sidebar { transition: none !important; }
        @media (max-width: 767px) { .bf-borrower-app .bf-sidebar-resizer { display: none; } }
        .bf-borrower-app #borrower-sidebar > div:first-child { gap: 8px !important; }
        .bf-borrower-app #borrower-sidebar input:focus {
          border-color: #c3c8fa !important;
          box-shadow: 0 0 0 4px rgba(79, 70, 229, .10) !important;
        }
        .bf-borrower-app #borrower-sidebar button[class*="bg-\\[\\#4338ca\\]"] {
          background: linear-gradient(135deg, #3f5bea, #5b45e0) !important;
          box-shadow: 0 8px 18px -8px rgba(67, 56, 202, .55) !important;
        }
        .bf-borrower-app #borrower-sidebar .bf-sidebar-tab[class*="bg-[#4338ca]"] {
          background: linear-gradient(135deg, #3f5bea, #5b45e0) !important;
          color: #ffffff !important;
          box-shadow: 0 8px 18px -8px rgba(67, 56, 202, .55) !important;
        }
        .bf-borrower-app #borrower-sidebar .bf-sidebar-tab[class*="bg-[#4338ca]"] span { color: #ffffff !important; }
        .bf-borrower-app > div:last-child {
          background: linear-gradient(180deg, #ffffff 0%, #fbfbff 100%) !important;
        }
        .bf-borrower-app > div:last-child > div:first-child {
          background: rgba(255,255,255,.94) !important;
          border-bottom-color: #ececf3 !important;
          backdrop-filter: blur(14px);
        }
        .bf-borrower-app [style*="border-left: 3px solid"] {
          border-left-color: #8b5cf6 !important;
          background: #ffffff !important;
          border: 1px solid #ececf4 !important;
          border-left-width: 3px !important;
          border-radius: 18px !important;
          box-shadow: 0 8px 28px rgba(69, 50, 112, .06) !important;
        }
        .bf-borrower-app [style*="border-left: 3px solid"] .bf-label { color: #5b21b6 !important; }
        .bf-borrower-app [style*="background: #1b2a41"] {
          background: linear-gradient(135deg, #3f5bea, #5b45e0) !important;
        }
        .bf-borrower-app textarea:focus { box-shadow: none !important; }
        .bf-borrower-app [style*="border: 1.5px solid #d9c9a8"] {
          border-color: #d8dcef !important;
          border-radius: 24px !important;
          background: #ffffff !important;
          box-shadow: 0 2px 6px rgba(15,23,42,.04), 0 12px 32px rgba(15,23,42,.06) !important;
        }
        .bf-borrower-app [style*="border: 1px solid #ddd2b8"] { border-color: #e0e3e9 !important; }
        .bf-borrower-app [style*="color: #a9824f"] { color: #5b21b6 !important; }
        .bf-borrower-app [style*="color: #6b6455"] { color: #727286 !important; }
        .bf-borrower-app [style*="background: #a9824f"] { background: linear-gradient(135deg, #6d28d9, #4f7eea) !important; }
        .bf-borrower-app [style*="color: #1b2a41"] { color: #202123 !important; }
        .bf-borrower-app button[class*="border-[#d9c9a8]"] { border-color: #e0e3e9 !important; color: #5d6677 !important; }
        .bf-borrower-app .bf-transcript > div { max-width: 820px !important; }
        .bf-borrower-app .bf-assistant-message {
          position: relative;
          min-height: 46px;
          padding: 2px 0 0 44px !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          color: #1e293b !important;
          font-family: "Manrope", "Inter", sans-serif !important;
        }
        .bf-borrower-app .bf-assistant-avatar {
          position: absolute;
          top: 0;
          left: 0;
          display: grid;
          width: 38px;
          height: 38px;
          place-items: center;
          border: 1px solid #cfc4ff;
          border-radius: 13px;
          background: linear-gradient(145deg, #f2edff, #eaf2ff);
          color: #7156cc;
          font-size: 22px;
          line-height: 1;
          box-shadow: 0 6px 16px rgba(82,66,189,.12), inset 0 1px 0 #fff;
        }
        .bf-borrower-app .bf-assistant-tools {
          display: flex;
          min-height: 0;
          justify-content: flex-end;
          margin: 0 0 10px;
        }
        .bf-borrower-app .bf-assistant-message.has-tools {
          display: block;
        }
        .bf-borrower-app .bf-assistant-message.has-tools .bf-assistant-tools {
          float: right;
          margin: 0 0 8px 18px;
        }
        .bf-borrower-app .bf-assistant-message.has-tools .bf-assistant-content {
          width: 100%;
        }
        .bf-borrower-app .bf-assistant-content {
          width: min(100%, 720px);
          color: #33415e !important;
          font-size: 15px !important;
          line-height: 1.7 !important;
          margin: 0 !important;
          text-align: left !important;
          overflow-wrap: anywhere;
        }
        .bf-borrower-app .bf-assistant-content > :first-child { margin-top: 0; }
        .bf-borrower-app .bf-assistant-content > :last-child { margin-bottom: 0; }
        .bf-borrower-app .bf-assistant-content p { margin: 0 0 12px; white-space: pre-wrap; }
        .bf-borrower-app .bf-assistant-content ul,
        .bf-borrower-app .bf-assistant-content ol { margin: 8px 0 14px; padding-left: 22px; }
        .bf-borrower-app .bf-assistant-content ul { list-style: disc; }
        .bf-borrower-app .bf-assistant-content ol { list-style: decimal; }
        .bf-borrower-app .bf-assistant-content li { margin: 5px 0; padding-left: 2px; }
        .bf-borrower-app .bf-assistant-content li > p { margin: 0; }
        .bf-borrower-app .bf-assistant-content strong { color: #20243a; font-weight: 750; }
        .bf-borrower-app .bf-assistant-content a { color: #5b45d6; font-weight: 650; text-decoration: underline; text-underline-offset: 3px; }
        .bf-borrower-app .bf-assistant-content h1,
        .bf-borrower-app .bf-assistant-content h2,
        .bf-borrower-app .bf-assistant-content h3 { margin: 18px 0 7px; color: #20243a; font-weight: 750; line-height: 1.35; }
        .bf-borrower-app .bf-assistant-content h1 { font-size: 18px; }
        .bf-borrower-app .bf-assistant-content h2 { font-size: 17px; }
        .bf-borrower-app .bf-assistant-content h3 { font-size: 16px; }
        .bf-borrower-app .bf-welcome-kicker { display: flex; align-items: center; gap: 7px; margin: 0 0 10px; color: #6b55c8; font-size: 10px; font-weight: 800; letter-spacing: .12em; line-height: 1.2; text-transform: uppercase; }
        .bf-borrower-app .bf-welcome-kicker::before { content: ""; width: 7px; height: 7px; flex: 0 0 7px; border-radius: 50%; background: linear-gradient(135deg,#7454df,#45bdb2); box-shadow: 0 0 0 4px rgba(116,84,223,.10); }
        .bf-borrower-app .bf-assistant-message.has-tools .bf-assistant-content > p:first-child { font-size: 16px; line-height: 1.72; }
        .bf-borrower-app .bf-loan-product-list { gap: 5px !important; padding: 8px !important; border: 1px solid rgba(224,228,242,.9); border-radius: 19px; background: linear-gradient(145deg,rgba(255,255,255,.94),rgba(248,249,255,.86)); box-shadow: 0 8px 26px rgba(43,54,105,.045),inset 0 1px 0 #fff; }
        .bf-borrower-app .bf-loan-product { min-height: 60px; padding: 10px 11px !important; border-radius: 14px !important; border: 1px solid transparent !important; transition: transform .18s ease,background .18s ease,box-shadow .18s ease !important; }
        .bf-borrower-app .bf-loan-product:not(.is-selected):hover { transform: translateY(-1px); background: #ffffff !important; border-color: #e8e8f5 !important; box-shadow: 0 5px 14px rgba(43,54,105,.06) !important; }
        .bf-borrower-app .bf-loan-product.is-selected { border-color: transparent !important; background: linear-gradient(110deg,#f5f3ff,#f0f7ff 60%,#f0fdfa) padding-box,linear-gradient(110deg,#675cf3,#9b59e8,#55b8ce) border-box !important; box-shadow: 0 7px 18px rgba(79,70,229,.12),inset 3px 0 0 #6658ec !important; }
        .bf-borrower-app .bf-loan-product .text-\[13px\] { font-size: 14px !important; font-weight: 650 !important; line-height: 1.25 !important; }
        .bf-borrower-app .bf-loan-product .text-\[11px\] { margin-top: 2px; color: #8a93a6 !important; font-size: 9px !important; line-height: 1.2 !important; }
        .bf-borrower-app .bf-loan-product-subtitle { display: block; max-width: 150px; margin-top: 2px; overflow: hidden; color: #8a93a6 !important; font-size: 8.5px !important; font-weight: 500 !important; line-height: 1.2 !important; text-overflow: ellipsis; white-space: nowrap; }
        .bf-borrower-app .bf-loan-product .text-\[10px\] { padding: 3px 7px !important; color: #78849b !important; background: #f3f5f8 !important; font-size: 9px !important; }
        .bf-borrower-app .bf-loan-product-badge { display: inline-flex; align-items: center; min-height: 22px; border: 1px solid #e6eaf1; color: #64748b !important; background: #f7f8fa !important; font-size: 9px !important; white-space: nowrap; }
        .bf-borrower-app .bf-loan-product-badge.is-selected { border-color: #bcbaff; color: #5145c5 !important; background: linear-gradient(135deg,#e7e8ff,#f1f2ff) !important; box-shadow: 0 2px 7px rgba(91,85,232,.13); }
        .bf-borrower-app .bf-loan-product.is-selected .text-\[13px\] { color: #20244a !important; }
        .bf-borrower-app .bf-assistant-message.is-long .bf-assistant-content {
          box-sizing: border-box;
          width: min(100%, 720px);
          padding: 18px 20px;
          border: 1px solid #e7e5f1;
          border-radius: 16px;
          background: linear-gradient(145deg, #ffffff 0%, #fbfbff 100%);
          box-shadow: 0 10px 30px rgba(69, 50, 112, .07);
        }
        .bf-borrower-app .bf-assistant-message.is-long .bf-assistant-content p { margin-bottom: 14px; }
        .bf-borrower-app .bf-assistant-message.is-long .bf-assistant-content ul,
        .bf-borrower-app .bf-assistant-message.is-long .bf-assistant-content ol { margin-top: 10px; margin-bottom: 16px; }
        @media (max-width: 640px) {
          .bf-borrower-app .bf-assistant-message { padding-left: 40px !important; }
          .bf-borrower-app .bf-assistant-avatar { width: 34px; height: 34px; border-radius: 12px; font-size: 20px; }
          .bf-borrower-app .bf-assistant-content { font-size: 14.5px !important; line-height: 1.65 !important; }
          .bf-borrower-app .bf-assistant-message.has-tools .bf-assistant-tools { float: none; margin: 0 0 10px; }
          .bf-borrower-app .bf-assistant-message.is-long .bf-assistant-content { padding: 15px 16px; border-radius: 14px; }
        }
        .bf-borrower-app .bf-user-message {
          border: 1px solid #cfc4ff !important;
          border-radius: 20px 20px 6px 20px !important;
          background: linear-gradient(135deg, #f6f3ff, #eef3ff) !important;
          color: #453b86 !important;
          box-shadow: 0 8px 22px rgba(91,79,207,.08) !important;
        }
        .bf-borrower-app .bf-composer-wrap { width: min(860px,100%) !important; max-width: 860px !important; }
        .bf-borrower-app .bf-composer {
          min-height: 56px;
          padding: 8px 8px 8px 16px !important;
          border: 1.5px solid transparent !important;
          border-radius: 24px !important;
          background: linear-gradient(#ffffff,#ffffff) padding-box,linear-gradient(105deg,#4f46e5 0%,#8b5cf6 26%,#d946ef 48%,#ec4899 66%,#14b8a6 84%,#4f7eea 100%) border-box !important;
          box-shadow: 0 8px 28px rgba(67,56,202,.09),0 2px 6px rgba(15,23,42,.04),inset 0 1px 0 #fff !important;
          transition: box-shadow .22s ease,transform .22s ease !important;
        }
        .bf-borrower-app .bf-composer:focus-within { border-color: transparent !important; background: linear-gradient(#ffffff,#ffffff) padding-box,linear-gradient(105deg,#4338ca 0%,#7c3aed 25%,#db2777 50%,#0891b2 75%,#2563eb 100%) border-box !important; box-shadow: 0 0 0 4px rgba(139,92,246,.12),0 14px 34px rgba(79,70,229,.14),inset 0 1px 0 #fff !important; transform: translateY(-1px); }
        .bf-borrower-app .bf-composer textarea { min-height: 42px; padding: 9px 4px !important; color: #202123 !important; font-size: 15px !important; }
        .bf-borrower-app .bf-composer textarea::placeholder { color: #8993a7 !important; }
        .bf-borrower-app .bf-composer > button { border-radius: 12px !important; }
        .bf-borrower-app .bf-composer > button:last-child { background: linear-gradient(135deg,#6d5ce7,#4f7eea) !important; color: #fff !important; box-shadow: none !important; }
        .bf-borrower-app .bf-composer > button:first-child { background: #f4f2f8 !important; color: #5b21b6 !important; border-color: #e0e3e9 !important; }
        .bf-borrower-app .bf-prefill {
          border-color: #e0dff0 !important;
          border-radius: 14px !important;
          background: #ffffff !important;
          color: #5d6677 !important;
          box-shadow: 0 3px 10px rgba(31,24,55,.05) !important;
        }
        .bf-borrower-app .bf-prefill:hover,
        .bf-borrower-app .bf-prefill:focus-visible {
          border-color: #c9c0f5 !important;
          background: #faf9ff !important;
          color: #5e4bd1 !important;
          box-shadow: 0 7px 16px rgba(91,79,207,.12) !important;
        }
        .bf-borrower-app .bf-new-app-backdrop { background: rgba(37,28,84,.34) !important; backdrop-filter: blur(5px); }
        .bf-borrower-app .bf-new-app-modal { max-width: 430px !important; padding: 26px !important; border: 1px solid #e7e3f3 !important; border-top: 0 !important; border-radius: 22px !important; background: #ffffff !important; box-shadow: 0 24px 70px rgba(31,24,55,.22) !important; }
        .bf-borrower-app .bf-new-app-title { color: #171720 !important; font-family: "Manrope", "Inter", sans-serif !important; font-size: 20px !important; font-weight: 750 !important; letter-spacing: -.02em; }
        .bf-borrower-app .bf-new-app-copy { color: #727286 !important; font-size: 14px !important; }
        .bf-borrower-app .bf-new-app-cancel { border: 1px solid #e0e3e9 !important; border-radius: 12px !important; background: #ffffff !important; color: #5d6677 !important; }
        .bf-borrower-app .bf-new-app-cancel:hover { border-color: #c9c0f5 !important; background: #faf9ff !important; color: #5e4bd1 !important; }
        .bf-borrower-app .bf-new-app-start { border: 0 !important; border-radius: 12px !important; background: linear-gradient(135deg,#6d28d9,#4f7eea) !important; box-shadow: 0 8px 18px rgba(91,79,207,.20) !important; }
        .bf-borrower-app .bf-new-app-start:hover { box-shadow: 0 10px 24px rgba(91,79,207,.28) !important; transform: translateY(-1px); }
        .bf-borrower-app [style*="border-top: 1px solid #e4e7eb"] { border-top-color: #e8ecf3 !important; }
        .bf-borrower-app .bf-back-home {
          min-height: 42px !important;
          padding: 0 18px !important;
          border-color: #ded8ff !important;
          border-radius: 16px !important;
          background: #faf9ff !important;
          color: #4338ca !important;
          box-shadow: 0 5px 16px rgba(91,79,207,.07) !important;
          font-size: 13px !important;
          font-weight: 700 !important;
        }
        .bf-borrower-app .bf-back-home:hover { background: #f3f0ff !important; border-color: #c9c0f5 !important; color: #5b21b6 !important; }
        .bf-borrower-app .bf-lending-architecture { overflow: hidden; border: 1px solid transparent !important; border-radius: 17px !important; background: linear-gradient(145deg,rgba(255,255,255,.96),rgba(244,247,255,.94)) padding-box,linear-gradient(115deg,rgba(99,102,241,.52),rgba(56,189,248,.36),rgba(167,139,250,.48)) border-box !important; box-shadow: 0 8px 22px rgba(44,58,120,.07),inset 0 1px 0 #fff !important; }
        .bf-borrower-app .bf-header-ai { display: grid; flex: 0 0 40px; width: 40px; height: 40px; place-items: center; border: 1px solid #cfc4ff; border-radius: 14px; background: linear-gradient(145deg,#f2edff,#eaf2ff); color: #7156cc; box-shadow: 0 6px 16px rgba(82,66,189,.10), inset 0 1px 0 #fff; }
        .bf-borrower-app .bf-header-ai svg { width: 20px; height: 20px; }
        .bf-borrower-app .bf-header-copy { display: flex; min-width: 0; flex-direction: column; gap: 2px; }
        .bf-borrower-app .bf-header-copy strong { overflow: hidden; color: #191927; font-size: 14px; font-weight: 750; line-height: 1.25; text-overflow: ellipsis; white-space: nowrap; }
        .bf-borrower-app .bf-header-copy small { display: flex; align-items: center; gap: 6px; color: #727286; font-size: 11px; font-weight: 550; }
        .bf-borrower-app .bf-header-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #34c98f; box-shadow: 0 0 0 3px rgba(52,201,143,.11); }
        .bf-borrower-app .bf-language-switcher {
          display: inline-flex !important;
          align-items: center;
          gap: 3px !important;
          padding: 4px !important;
          border: 1px solid #e0e3e9 !important;
          border-radius: 12px !important;
          background: #ffffff !important;
          box-shadow: 0 4px 12px rgba(31,24,55,.06) !important;
        }
        .bf-borrower-app .bf-language-switcher button {
          min-width: 38px;
          min-height: 28px;
          padding: 4px 8px !important;
          border-radius: 8px !important;
          color: #727286 !important;
          font-size: 11px !important;
        }
        .bf-borrower-app .bf-language-switcher button[style*="background: rgb(27, 42, 65)"],
        .bf-borrower-app .bf-language-switcher button[style*="background: #1b2a41"] {
          background: linear-gradient(135deg, #6d28d9, #4f7eea) !important;
          color: #ffffff !important;
          box-shadow: 0 4px 10px rgba(91,79,207,.20) !important;
        }
        .bf-borrower-app .bf-journey-loader { display: flex; align-items: flex-start; gap: 14px; padding: 6px 2px; }
        .bf-borrower-app .bf-journey-loader__emblem { position: relative; display: grid; place-items: center; flex: 0 0 46px; width: 46px; height: 46px; border-radius: 15px; background: linear-gradient(145deg, #eeeaff, #e9f2ff); color: #7156cc; }
        .bf-borrower-app .bf-journey-loader__emblem::before { content: ""; position: absolute; inset: -3px; border: 1.5px solid transparent; border-top-color: #a699e7; border-right-color: #d1c7f3; border-radius: 18px; animation: bfJourneyOrbit 2.4s linear infinite; }
        .bf-borrower-app .bf-journey-loader__emblem svg { width: 23px; height: 23px; animation: bfJourneyGlow 2.4s ease-in-out infinite; }
        .bf-borrower-app .bf-journey-loader__copy { min-width: 0; flex: 1; }
        .bf-borrower-app .bf-journey-loader__copy strong { display: block; color: #53476c; font-size: 12px; line-height: 1.7; }
        .bf-borrower-app .bf-journey-loader__copy > span { display: block; margin: 2px 0 12px; color: #9b91af; font-size: 10px; line-height: 1.7; }
        .bf-borrower-app .bf-journey-loader__shimmer { display: grid; gap: 6px; max-width: 215px; }
        .bf-borrower-app .bf-journey-loader__shimmer i { display: block; height: 5px; border-radius: 9px; background: linear-gradient(90deg,#efedf6 0%,#e4dcfa 50%,#efedf6 100%); background-size: 200% 100%; animation: bfJourneyShimmer 2.2s ease-in-out infinite; }
        .bf-borrower-app .bf-journey-loader__shimmer i:nth-child(2) { width: 65%; animation-delay: .3s; }
        @keyframes bfJourneyOrbit { to { transform: rotate(360deg); } }
        @keyframes bfJourneyGlow { 50% { opacity: .6; transform: scale(.93); } }
        @keyframes bfJourneyShimmer { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }
        @media (prefers-reduced-motion: reduce) { .bf-borrower-app .bf-journey-loader__emblem::before, .bf-borrower-app .bf-journey-loader__emblem svg, .bf-borrower-app .bf-journey-loader__shimmer i { animation: none; } }
        .bf-borrower-app .bf-journeys-response-loader { display: flex; width: min(520px,100%); flex-direction: column; align-items: stretch; box-sizing: border-box; padding: 16px 18px 14px; border: 1px solid #e5e1f4; border-radius: 18px; color: #40385f; background: linear-gradient(145deg,rgba(255,255,255,.99),rgba(248,247,255,.98)); box-shadow: 0 12px 32px rgba(75,59,130,.09); }
        .bf-borrower-app .bf-journeys-thinking-head { display: flex; align-items: center; gap: 12px; }
        .bf-borrower-app .bf-journeys-thinking-emblem { position: relative; display: grid; flex: 0 0 38px; width: 38px; height: 38px; place-items: center; border-radius: 12px; color: #fff; background: linear-gradient(135deg,#7454df,#4f7eea 68%,#45bdb2); box-shadow: 0 7px 18px rgba(84,69,192,.22); }
        .bf-borrower-app .bf-journeys-thinking-emblem::before { content: ""; position: absolute; inset: -4px; border: 1px solid rgba(113,86,217,.24); border-radius: 15px; animation: bfThinkingHalo 1.8s ease-out infinite; }
        .bf-borrower-app .bf-journeys-thinking-emblem svg { width: 18px; height: 18px; animation: bfThinkingSpark 1.8s ease-in-out infinite; }
        .bf-borrower-app .bf-journeys-thinking-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 3px; }
        .bf-borrower-app .bf-journeys-thinking-text { color: #40385f; font-size: 15px; font-weight: 750; letter-spacing: -.01em; line-height: 1.35; animation: bfThinkingPhrase .32s ease both; }
        .bf-borrower-app .bf-journeys-thinking-note { overflow: hidden; color: #817997; font-size: 11.5px; font-weight: 520; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; animation: bfThinkingPhrase .38s ease both; }
        .bf-borrower-app .bf-journeys-thinking-dots { display: inline-flex; flex: 0 0 auto; align-items: center; gap: 4px; padding: 0 2px; }
        .bf-borrower-app .bf-journeys-thinking-dots i { width: 5px; height: 5px; border-radius: 50%; background: #7659d8; animation: bfThinkingDot 1.2s ease-in-out infinite; }
        .bf-borrower-app .bf-journeys-thinking-dots i:nth-child(2) { animation-delay: .16s; }
        .bf-borrower-app .bf-journeys-thinking-dots i:nth-child(3) { animation-delay: .32s; }
        .bf-borrower-app .bf-journeys-thinking-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
        .bf-borrower-app .bf-journeys-thinking-step { position: relative; display: flex; align-items: center; gap: 6px; min-width: 0; color: #a6a1b5; font-size: 10px; font-weight: 650; line-height: 1.2; }
        .bf-borrower-app .bf-journeys-thinking-step::after { content: ""; position: absolute; top: 5px; right: 8px; left: 18px; height: 2px; border-radius: 99px; background: #eceaf3; }
        .bf-borrower-app .bf-journeys-thinking-step:last-child::after { display: none; }
        .bf-borrower-app .bf-journeys-thinking-step span { position: relative; z-index: 1; display: grid; width: 12px; height: 12px; flex: 0 0 12px; place-items: center; border: 2px solid #ddd9ed; border-radius: 50%; background: #fff; }
        .bf-borrower-app .bf-journeys-thinking-step.is-active { color: #6750c9; }
        .bf-borrower-app .bf-journeys-thinking-step.is-active span { border-color: #7352dc; background: #7352dc; box-shadow: 0 0 0 4px rgba(115,82,220,.11); }
        .bf-borrower-app .bf-journeys-thinking-step.is-active span::after { content: ""; width: 4px; height: 4px; border-radius: 50%; background: #fff; }
        .bf-borrower-app .bf-journeys-thinking-step.is-done { color: #4b9c86; }
        .bf-borrower-app .bf-journeys-thinking-step.is-done span { border-color: #60b89f; background: #60b89f; }
        .bf-borrower-app .bf-journeys-thinking-step.is-done span::after { content: "✓"; color: #fff; font-size: 8px; font-weight: 800; }
        @keyframes bfThinkingPhrase { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
        @keyframes bfThinkingHalo { 0% { opacity: .75; transform: scale(.88); } 75%,100% { opacity: 0; transform: scale(1.18); } }
        @keyframes bfThinkingSpark { 50% { opacity: .72; transform: rotate(90deg) scale(.9); } }
        @keyframes bfThinkingDot { 0%,60%,100% { opacity: .3; transform: translateY(0); } 30% { opacity: 1; transform: translateY(-3px); } }
        @media (max-width: 640px) { .bf-borrower-app .bf-journeys-response-loader { width: 100%; padding: 13px 14px 12px; border-radius: 16px; } .bf-borrower-app .bf-journeys-thinking-emblem { flex-basis: 36px; width: 36px; height: 36px; } .bf-borrower-app .bf-journeys-thinking-text { font-size: 14px; } .bf-borrower-app .bf-journeys-thinking-note { font-size: 11px; } .bf-borrower-app .bf-journeys-thinking-step { font-size: 9px; } .bf-borrower-app .bf-journeys-thinking-steps { gap: 4px; margin-top: 14px; } }
        @media (prefers-reduced-motion: reduce) { .bf-borrower-app .bf-journeys-thinking-emblem::before, .bf-borrower-app .bf-journeys-thinking-emblem svg, .bf-borrower-app .bf-journeys-thinking-text, .bf-borrower-app .bf-journeys-thinking-note, .bf-borrower-app .bf-journeys-thinking-dots i { animation: none; } }
        /* Keep the loan journey status calm and consistent with Life and Professions. */
        .bf-borrower-app .bf-journeys-response-loader { display: inline-flex; width: auto; max-width: min(100%, 430px); flex-direction: row; align-items: center; gap: 9px; padding: 8px 12px; border: 1px solid #ebe8f5; border-radius: 12px; background: #fbfaff; box-shadow: 0 4px 14px rgba(86,62,150,.05); }
        .bf-borrower-app .bf-journeys-response-loader { padding: 5px 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; }
        .bf-borrower-app .bf-journeys-thinking-head { display: contents; }
        .bf-borrower-app .bf-journeys-thinking-emblem { display: grid; width: 9px; height: 9px; flex: 0 0 9px; border: 0; border-radius: 50%; background: #7459d2; box-shadow: 0 0 0 4px rgba(116,89,210,.11); }
        .bf-borrower-app .bf-journeys-thinking-emblem::before { display: none; }
        .bf-borrower-app .bf-journeys-thinking-emblem svg { display: none; }
        .bf-borrower-app .bf-journeys-thinking-copy { display: contents; }
        .bf-borrower-app .bf-journeys-thinking-text { color: #5e5380; font-size: 14px; font-weight: 650; line-height: 1.35; background: none; -webkit-text-fill-color: initial; animation: bfSimplePhrase .3s ease both; }
        .bf-borrower-app .bf-journeys-thinking-note { margin-left: 3px; padding: 0; border: 0; color: #9a93ab; background: transparent; font-size: 11px; font-weight: 500; line-height: 1.35; animation: bfSimplePhrase .35s ease both; }
        .bf-borrower-app .bf-journeys-thinking-note { display: none; }
        .bf-borrower-app .bf-journeys-thinking-dots { gap: 3px; }
        .bf-borrower-app .bf-journeys-thinking-dots i { width: 4px; height: 4px; background: #9b8bda; }
        .bf-borrower-app .bf-journeys-thinking-steps { display: none; }
        @keyframes bfSimplePhrase { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
        @media (max-width: 640px) { .bf-borrower-app .bf-journeys-response-loader { width: auto; max-width: 100%; padding: 7px 10px; } .bf-borrower-app .bf-journeys-thinking-text { font-size: 13.5px; } .bf-borrower-app .bf-journeys-thinking-note { font-size: 10.5px; } }
        @media (prefers-reduced-motion: reduce) { .bf-borrower-app .bf-journeys-thinking-text, .bf-borrower-app .bf-journeys-thinking-note, .bf-borrower-app .bf-journeys-thinking-dots i { animation: none; } }
      `}</style>

      {mobileSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[1px] md:hidden"
          aria-label="Close sidebar"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Clean, Modern Sidebar matching reference design */}
      <div
        id="borrower-sidebar"
        className={`bf-sidebar ${sidebarCollapsed ? "bf-sidebar-collapsed" : ""} ${mobileSidebarOpen ? "flex" : "hidden"} fixed inset-y-0 left-0 z-50 w-[min(88vw,325px)] flex-col md:relative md:inset-auto md:z-auto md:flex ${
          sidebarCollapsed ? "md:w-[68px]" : "md:w-[300px] lg:w-[325px]"
        } shrink-0 p-3.5 bg-white border-r border-[#e5e7eb] justify-between overflow-hidden shadow-[2px_0_12px_rgba(0,0,0,0.08)] md:shadow-[2px_0_12px_rgba(0,0,0,0.02)] transition-all duration-200`}
      >
        {sidebarCollapsed ? (
          <div className="flex flex-col items-center gap-3 w-full">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              title="Expand Sidebar"
            >
              <span className="text-sm font-bold">›</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewChatDialog(true)}
              className="w-9 h-9 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
              title="New Application"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarCollapsed(false);
                setSidebarView("loans");
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                sidebarView === "loans"
                  ? "bg-[#4338ca] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
              title="Loan Products"
            >
              💳
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarCollapsed(false);
                const storedUid =
                  typeof window !== "undefined"
                    ? localStorage.getItem("userId")
                    : null;
                if (!storedUid) {
                  setShowLoginModal(true);
                  return;
                }
                fetchUserHistory(storedUid);
                setSidebarView("history");
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                sidebarView === "history"
                  ? "bg-[#4338ca] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
              title="Application History"
            >
              📋
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 min-h-0 flex-1 overflow-hidden">
            {/* Brand Header & Collapse Icon */}
            <div className="bf-sidebar-brand-header flex items-center justify-between pb-2 shrink-0">
              <div className="bf-brand-slot flex min-w-0 items-center gap-1.5">
                {brandLogo ? (
                  <img
                    src={brandLogo}
                    alt={brandName}
                    className={`bf-brand-logo block w-auto object-contain object-left ${
                      isTvRadhakrishnaBrand
                        ? "bf-brand-logo--tv h-12 max-w-[235px]"
                        : isAskOxyBrand
                          ? "h-12 max-w-[235px]"
                          : "h-9 max-w-[210px]"
                    }`}
                  />
                ) : (
                  <span className="truncate text-[18px] font-extrabold tracking-tight text-[#0f172a]">
                    {brandName}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="hidden md:flex w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 items-center justify-center transition-colors cursor-pointer"
                title="Collapse sidebar"
              >
                <span className="text-xs font-bold leading-none">‹</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl leading-none text-slate-600 hover:bg-slate-200 md:hidden"
                aria-label="Close sidebar"
              >
                ×
              </button>
            </div>

            {/* Pill Search Bar */}
            <div className="bf-sidebar-search relative flex items-center w-full mb-1 shrink-0">
              <span className="absolute left-3.5 text-slate-400 text-xs pointer-events-none">
                🔍
              </span>
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder={
                  sidebarView === "loans"
                    ? "Search loan products..."
                    : "Search applications..."
                }
                className="bf-sidebar-search-input w-full pl-9 pr-7 py-2 bg-slate-100/80 hover:bg-slate-100 focus:bg-white text-slate-800 placeholder-slate-400 text-[13px] rounded-full border border-transparent focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
              />
              {sidebarSearch && (
                <button
                  type="button"
                  onClick={() => setSidebarSearch("")}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 text-[11px] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Segmented Pill Tabs: Loans & History */}
            <div className="bf-sidebar-tabs flex items-center gap-2 mb-1 shrink-0">
              <button
                type="button"
                onClick={() => setSidebarView("loans")}
                className={`bf-sidebar-tab flex-1 py-2 px-3 rounded-full text-[13px] font-semibold transition-all cursor-pointer text-center ${
                  sidebarView === "loans"
                    ? "bg-[#4338ca] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                }`}
              >
                Loans
              </button>
              <button
                type="button"
                onClick={() => {
                  const storedUid =
                    typeof window !== "undefined"
                      ? localStorage.getItem("userId")
                      : null;
                  if (!storedUid) {
                    setShowLoginModal(true);
                    return;
                  }
                  fetchUserHistory(storedUid);
                  setSidebarView("history");
                }}
                className={`bf-sidebar-tab flex-1 py-2 px-3 rounded-full text-[13px] font-semibold transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                  sidebarView === "history"
                    ? "bg-[#4338ca] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                }`}
              >
                <span>History</span>
                {validHistory.length > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                      sidebarView === "history"
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {validHistory.length}
                  </span>
                )}
              </button>
            </div>

            {/* New Application Button */}
            <button
              type="button"
              onClick={() => setShowNewChatDialog(true)}
              className="bf-sidebar-new flex items-center justify-center gap-1.5 w-full py-1.5 px-3 rounded-full text-[12px] font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-200/50 transition-all cursor-pointer mb-2 shadow-2xs shrink-0"
            >
              <span className="text-[14px] leading-none font-bold">+</span>
              <span>New Application</span>
            </button>

            {/* Dynamic Content: Loan Products OR History */}
            {sidebarView === "history" ? (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="text-[11px] font-bold tracking-wider uppercase text-slate-400 px-1 mb-2 shrink-0 flex items-center justify-between">
                  <span>APPLICATION HISTORY</span>
                  <button
                    type="button"
                    onClick={() => setSidebarView("loans")}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                  >
                    ← Loans
                  </button>
                </div>

                {/* History Items List */}
                <div className="flex flex-col gap-2 overflow-y-auto pr-1 flex-1 min-h-0">
                  {loadingHistory ? (
                    <div className="py-8 text-center text-slate-400 text-[12px]">
                      <div className="inline-block animate-spin rounded-full h-5 w-5 border-2 border-indigo-600 border-t-transparent mb-2"></div>
                      <div>Loading applications…</div>
                    </div>
                  ) : validHistory.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-[12px] px-2">
                      <div className="text-2xl mb-1.5">📂</div>
                      <div className="font-semibold text-slate-600">
                        No past applications
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Start your application by typing in the chat.
                      </div>
                    </div>
                  ) : (
                    (() => {
                      const filteredHistory = validHistory.filter(
                        (item: any) => {
                          if (!sidebarSearch.trim()) return true;
                          const q = sidebarSearch.toLowerCase();
                          const purpose = (
                            item.bfLoanPurpose || "Loan Application"
                          ).toLowerCase();
                          const amount = item.bfRequestedLoanAmount
                            ? String(item.bfRequestedLoanAmount)
                            : "";
                          const st = (item.bfStage || "").toLowerCase();
                          return (
                            purpose.includes(q) ||
                            amount.includes(q) ||
                            st.includes(q)
                          );
                        }
                      );

                      if (filteredHistory.length === 0) {
                        return (
                          <div className="py-6 text-center text-slate-400 text-xs">
                            No applications match &quot;{sidebarSearch}&quot;
                          </div>
                        );
                      }

                      return filteredHistory.map((item: any) => {
                        const isCurrent = item.bfSessionId === sessionId;
                        return (
                          <button
                            key={item.bfSessionId}
                            type="button"
                            onClick={() => loadPastSession(item.bfSessionId)}
                            className={`text-left p-3 rounded-2xl border transition-all cursor-pointer shrink-0 flex flex-col gap-1.5 ${
                              isCurrent
                                ? "bg-[#eef2ff] border-indigo-200 shadow-2xs"
                                : "bg-white hover:bg-slate-50/80 border-slate-200/70 hover:border-indigo-200 shadow-2xs"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-2 min-w-0">
                                {isCurrent ? (
                                  <span className="w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-indigo-200 shrink-0" />
                                ) : (
                                  <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                                )}
                                <span
                                  className={`text-[12.5px] truncate ${
                                    isCurrent
                                      ? "font-bold text-slate-900"
                                      : "font-semibold text-slate-700"
                                  }`}
                                >
                                  {item.bfLoanPurpose || "Loan Application"}
                                </span>
                              </div>
                              <div className="shrink-0 flex items-center gap-1">
                                <span className="text-[11.5px] font-bold text-indigo-700">
                                  {item.bfRequestedLoanAmount != null
                                    ? `₹${Number(
                                        item.bfRequestedLoanAmount
                                      ).toLocaleString("en-IN")}`
                                    : ""}
                                </span>
                                {isCurrent && (
                                  <span className="text-indigo-600 text-xs font-bold">
                                    ✓
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 pl-4">
                              <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                                {(item.bfStage || "IN PROGRESS").replaceAll(
                                  "_",
                                  " "
                                )}
                              </span>
                              <span className="text-slate-400">
                                {item.bfCreatedAt
                                  ? new Date(
                                      item.bfCreatedAt
                                    ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                    })
                                  : ""}
                              </span>
                            </div>
                          </button>
                        );
                      });
                    })()
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="text-[11px] font-bold tracking-wider uppercase text-slate-400 px-1 mb-2 shrink-0 flex items-center justify-between">
                  <span>LOAN PRODUCTS</span>
                  <span className="text-[9.5px] font-semibold text-slate-400">
                    Core Offers
                  </span>
                </div>

                {/* Clean, Unified Loan Types List (No Rainbow Clutter) */}
                <div className="bf-loan-product-list flex flex-col gap-1.5 overflow-y-auto pr-1 flex-1 min-h-0">
                  {(() => {
                    const filteredLoans = LOAN_TYPES.filter((loan) => {
                      if (!sidebarSearch.trim()) return true;
                      const q = sidebarSearch.toLowerCase();
                      return (
                        loan.name.toLowerCase().includes(q) ||
                        loan.subtitle.toLowerCase().includes(q) ||
                        loan.badge.toLowerCase().includes(q)
                      );
                    });

                    if (filteredLoans.length === 0) {
                      return (
                        <div className="py-6 text-center text-slate-400 text-xs">
                          No loan products match &quot;{sidebarSearch}&quot;
                        </div>
                      );
                    }

                    return filteredLoans.map((loan) => {
                      const isSelected = selectedLoanId === loan.id;
                      return (
                        <button
                          key={loan.id}
                          type="button"
                          onClick={() => {
                            setSelectedLoanId(loan.id);
                            setMessages((previous) =>
                              previous.length === 1 && previous[0].role === "ASSISTANT"
                                ? [{ role: "ASSISTANT", text: getLoanProductWelcomeMessage(languageRef.current, brandName, loan) }]
                                : previous,
                            );
                            setMobileSidebarOpen(false);
                          }}
                          className={`bf-loan-product${isSelected ? " is-selected" : ""} group text-left px-3.5 py-2.5 rounded-2xl transition-all cursor-pointer shrink-0 flex items-center justify-between ${
                            isSelected
                              ? "bg-[#eef2ff] border border-indigo-100/90 shadow-2xs"
                              : "hover:bg-slate-50 border border-transparent"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 pr-2">
                            {isSelected ? (
                              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 ring-4 ring-indigo-100 shrink-0" />
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-slate-300 group-hover:bg-slate-400 shrink-0" />
                            )}
                            <div className="flex flex-col min-w-0">
                              <span
                                className={`text-[13px] tracking-tight truncate ${
                                  isSelected
                                    ? "font-semibold text-slate-900"
                                    : "font-medium text-slate-700 group-hover:text-slate-900"
                                }`}
                              >
                                {loan.name}
                              </span>
                              <span className="bf-loan-product-subtitle text-[11px] text-slate-400 truncate leading-tight">
                                {loan.subtitle}
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-1.5">
                            <span className={`bf-loan-product-badge text-[10px] font-medium px-2 py-0.5 rounded-full ${isSelected ? "is-selected" : ""}`}>
                              {loan.badge}
                            </span>
                          </div>
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dual Lending Architecture: Clean & Refined */}
        {!sidebarCollapsed && (
          <div className="pt-2 border-t border-slate-100 shrink-0">
            <div className="bf-lending-architecture rounded-xl px-3 py-2 bg-slate-50/80 border border-slate-200/70 shadow-2xs">
              <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <span className="text-amber-500 text-[12px]">⚡</span>
                <span>Lending Architecture</span>
              </div>

              <div className="space-y-1 text-[10px] leading-snug">
                <div className="flex items-center gap-1.5">
                  <span className="text-indigo-600 font-bold">✓</span>
                  <span>
                    <strong className="text-slate-800">≤ ₹10L:</strong>
                    <span className="text-slate-700 font-medium"> OxyLoans</span>
                    <span className="text-slate-500"> (P2P NBFC)</span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>
                    <strong className="text-slate-800">&gt; ₹10L:</strong>
                    <span className="text-slate-700 font-medium">
                      {" "}
                      Oxy Finserve
                    </span>
                    <span className="text-slate-500"> (Banks / NBFCs)</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        {!sidebarCollapsed && (
          <button
            type="button"
            className="bf-sidebar-resizer"
            onPointerDown={borrowerSidebar.beginResize}
            onDoubleClick={borrowerSidebar.resetWidth}
            aria-label="Resize borrower sidebar"
            title="Drag to resize. Double-click to reset."
          />
        )}
      </div>

      <div className="flex min-h-0 flex-col flex-1 min-w-0">
        {/* Letterhead bar */}
        <div
          className="h-[56px] md:h-[64px] min-h-[56px] md:min-h-[64px] flex items-center justify-between px-4 md:px-7"
          style={{ background: "#ffffff", borderBottom: "1px solid #e4e7eb" }}
        >
          <div className="flex min-w-0 items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => {
                setSidebarCollapsed(false);
                setMobileSidebarOpen(true);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-xs md:hidden"
              aria-label="Open sidebar"
              aria-controls="borrower-sidebar"
              aria-expanded={mobileSidebarOpen}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
            </button>
            <div className="flex min-w-0 items-center md:hidden">
              {brandLogo ? (
                <img
                  src={brandLogo}
                  alt={brandName}
                  className={`bf-mobile-brand-logo block w-auto object-contain object-left ${
                    isTvRadhakrishnaBrand
                      ? "h-9 max-w-[180px] sm:h-10 sm:max-w-[220px]"
                      : isAskOxyBrand
                        ? "h-9 max-w-[180px] sm:h-10 sm:max-w-[220px]"
                        : "h-7 max-w-[145px] sm:max-w-[180px]"
                  }`}
                />
              ) : (
                <span className="truncate text-[14px] font-bold text-slate-800">
                  {brandName}
                </span>
              )}
            </div>
            <div className="hidden min-w-0 items-center gap-3 md:flex">
              <span className="bf-header-ai" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="m12 4 2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
              </span>
              <span className="bf-header-copy">
                <strong>{headerLabel}</strong>
                <small><i className="bf-header-status-dot" style={connectionError || isClosed ? { background: "#ef6b5b", boxShadow: "0 0 0 3px rgba(239,107,91,.11)" } : undefined} />Loan Journey</small>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                window.location.href = "/";
              }}
              className="bf-back-home flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[12px] font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 sm:px-3"
              title="Go to OxyJourneys Home Landing Page"
            >
              <span>←</span>
              <span className="hidden sm:inline">Back to Home</span>
            </button>
          </div>
        </div>

        {bannerText && (
          <div
            className="px-4 md:px-7 py-3 text-[13px] flex items-center justify-between"
            style={{
              background: "#f6e4de",
              borderBottom: "1px solid #e3bfae",
              color: "#a3452f",
            }}
          >
            <span>{bannerText}</span>
            <button
              onClick={() => {
                setConnectionError(null);
                setFileError(null);
              }}
              className="ml-4 flex-none text-[12px] font-semibold underline hover:no-underline"
            >
              {ui.dismiss}
            </button>
          </div>
        )}

        {/* Transcript */}
        <div className="bf-transcript min-h-0 flex-1 overflow-y-auto py-4 overscroll-contain md:py-8" ref={scrollRef}>
          {messages.map((m, i) => (
            <div
              key={i}
              className="w-full max-w-[700px] mx-auto mb-4 md:mb-5 px-4 md:px-7"
            >
              {m.role === "ASSISTANT" ? (
                <div
                  className={`bf-assistant-message${i === 0 ? " has-tools" : ""}${i > 0 && (m.text.length > 180 || m.text.includes("\n")) ? " is-long" : ""} pl-3 md:pl-4 pr-3 md:pr-4 py-3 rounded-r-lg`}
                  style={{
                    borderLeft: "3px solid #a9824f",
                    background: "#fafafa",
                  }}
                >
                  <span className="bf-assistant-avatar" aria-hidden="true">✧</span>
                  {i === 0 && (
                    <div className="bf-assistant-tools">
                      <div className="bf-language-switcher flex items-center gap-1 bg-white px-2 py-0.5 rounded-md border border-[#ddd2b8] shadow-xs">
                        <span className="text-[11px] text-[#6b6455] font-medium mr-0.5">
                          🌐
                        </span>
                        {LANGUAGE_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setLanguage(opt.key)}
                            className="bf-language-button px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer"
                            style={{
                              background:
                                language === opt.key
                                  ? "#1b2a41"
                                  : "transparent",
                              color:
                                language === opt.key ? "#ffffff" : "#6b6455",
                            }}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="bf-assistant-content">
                    {i === 0 && (
                      <div className="bf-welcome-kicker">
                        {LOAN_TYPES.find((loan) => loan.id === selectedLoanId)?.name || "Loan assistance"}
                      </div>
                    )}
                    <MessageMarkdown components={borrowerMarkdownComponents}>
                      {m.text}
                    </MessageMarkdown>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <div
                    className="bf-user-message px-3.5 py-2.5 text-[14px] md:text-[14.5px] leading-relaxed max-w-[85%] md:max-w-[480px] whitespace-pre-wrap text-white"
                    style={{
                      background: "#1b2a41",
                      borderRadius: "8px 8px 2px 8px",
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              )}
            </div>
          ))}

          {(sending || uploading) && (
            <div className="w-full max-w-[700px] mx-auto mb-5 px-4 md:px-7">
              <div className="bf-journeys-response-loader" role="status" aria-live="polite" aria-label="Preparing a response">
                <div className="bf-journeys-thinking-head">
                <span className="bf-journeys-thinking-emblem" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none"><path d="m12 4 2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                </span>
                <div className="bf-journeys-thinking-copy" key={uploading ? "uploading" : thinkingStep}>
                  <span className="bf-journeys-thinking-text">{uploading ? ui.verifying : THINKING_STEPS[thinkingStep].title}</span>
                  <span className="bf-journeys-thinking-note">{uploading ? "Checking your documents and continuing the journey" : THINKING_STEPS[thinkingStep].note}</span>
                </div>
                <span className="bf-journeys-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
                </div>
                {!uploading && (
                  <div className="bf-journeys-thinking-steps" aria-hidden="true">
                    {THINKING_STEPS.map((step, index) => (
                      <div key={step.title} className={`bf-journeys-thinking-step ${index < thinkingStep ? "is-done" : index === thinkingStep ? "is-active" : ""}`}>
                        <span />
                        <label>{step.title.replace(" your request", "")}</label>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Final step: application registered — our team contacts the borrower */}
          {isSubmitted && !sending && !uploading && (
            <div className="w-full max-w-[700px] mx-auto mb-5 px-4 md:px-7">
              <div
                className="p-4 md:p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5"
                style={{ background: "#1b2a41", color: "#ffffff" }}
              >
                <div className="flex-1">
                  <div className="bf-serif text-[16px] font-medium text-[#e7d3ae]">
                    {ui.loginTitle}
                  </div>
                  <div
                    className="text-[13px] mt-1 leading-relaxed"
                    style={{ color: "#c9cfdb" }}
                  >
                    {ui.loginBody}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Declined / closed */}
          {isClosed && !sending && !uploading && (
            <div className="w-full max-w-[700px] mx-auto mb-5 px-4 md:px-7">
              <div
                className="p-4 md:p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5"
                style={{ background: "#f6e4de", border: "1px solid #e3bfae" }}
              >
                <div className="flex-1">
                  <div
                    className="bf-serif text-[16px] font-medium"
                    style={{ color: "#a3452f" }}
                  >
                    {ui.closedTitle}
                  </div>
                  <div
                    className="text-[13px] mt-1"
                    style={{ color: "#6b6455" }}
                  >
                    {ui.closedBody}
                  </div>
                </div>
                <button
                  onClick={resetChat}
                  className="shrink-0 px-4 py-2 rounded-lg text-[13px] font-semibold text-white"
                  style={{ background: "#1b2a41" }}
                >
                  {ui.newApplication}
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          className="shrink-0 px-3 pb-2 pt-2.5 sm:px-4 md:px-7 md:pb-6 md:pt-4"
          style={{ background: "#ffffff", borderTop: "1px solid #e4e7eb", paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
        >
          <div className="bf-composer-wrap w-full max-w-[700px] mx-auto">
            {pendingFiles.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {pendingFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px]"
                    style={{
                      background: "#fafafa",
                      border: "1px solid #ddd2b8",
                      color: "#1b2a41",
                    }}
                  >
                    <FilePreviewThumbnail file={file} />
                    <span className="max-w-[160px] truncate font-medium">
                      {file.name}
                    </span>
                    <button
                      onClick={() => removePendingFile(index)}
                      className="flex-none w-4 h-4 rounded-full flex items-center justify-center hover:bg-[#f0ece0]"
                      style={{ color: "#a3452f" }}
                      title="Remove"
                    >
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                      >
                        <path
                          d="M18 6 6 18M6 6l12 12"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Suggested quick replies (4 complete sentence suggestions) */}
            {suggestedReplies &&
              suggestedReplies.length > 0 &&
              !inputDisabled &&
              !isClosed && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none px-0.5">
                  {suggestedReplies.slice(0, 4).map((pill, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePillClick(pill)}
                      title="Click to select this response"
                      className="bf-prefill px-3 py-1.5 text-[12px] md:text-[12.5px] font-medium rounded-full bg-white border border-[#d9c9a8] text-[#1b2a41] hover:bg-[#1b2a41] hover:text-white hover:border-[#1b2a41] transition-all whitespace-nowrap shadow-sm shrink-0 flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <span className="text-[11px] opacity-70">💬</span>
                      <span>{pill}</span>
                    </button>
                  ))}
                </div>
              )}

            <div
              className="bf-composer flex items-end gap-2.5 px-3 py-2 rounded-xl transition-shadow"
              style={{
                border: "1.5px solid #d9c9a8",
                background: "#fafafa",
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}
            >
              <button
                onClick={handleFileClick}
                disabled={inputDisabled || isSubmitted}
                title="Attach a document"
                className="flex-none w-8 h-8 rounded flex items-center justify-center bg-white transition-colors disabled:opacity-50"
                style={{ border: "1px solid #ddd2b8", color: "#6b6455" }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    d="M21.44 11.05l-9.19 9.19a5 5 0 0 1-7.07-7.07l9.19-9.19a3.5 3.5 0 0 1 4.95 4.95l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*,application/pdf,.doc,.docx"
                multiple
                onChange={handleFileChange}
              />

              <textarea
                ref={textareaRef}
                rows={1}
                placeholder={
                  isClosed
                    ? ui.closedPlaceholder
                    : language === "TE" ? (translateUiText(inputPlaceholder) === inputPlaceholder ? ui.placeholder : translateUiText(inputPlaceholder)) : inputPlaceholder || ui.placeholder
                }
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  const el = e.target;
                  el.style.height = "auto";
                  el.style.height = Math.min(el.scrollHeight, 160) + "px";
                }}
                onKeyDown={handleKeyDown}
                className="flex-1 resize-none border-none outline-none py-1 text-[14.5px] bg-transparent placeholder:text-[#a3a9b3] disabled:text-[#c2c6cc] overflow-y-auto"
                style={{ maxHeight: "160px", minHeight: "24px" }}
              />

              <button
                onClick={toggleListening}
                disabled={inputDisabled}
                title={isListening ? "Stop listening" : "Voice input"}
                className={`flex-none w-8 h-8 rounded flex items-center justify-center transition-all ${isListening ? "animate-pulse" : "bg-white"} disabled:opacity-50`}
                style={{
                  border: isListening
                    ? "1px solid #ef4444"
                    : "1px solid #ddd2b8",
                  background: isListening ? "#ef4444" : "#ffffff",
                  color: isListening ? "#ffffff" : "#6b6455",
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M19 10v2a7 7 0 0 1-14 0v-2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="12"
                    y1="19"
                    x2="12"
                    y2="23"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="8"
                    y1="23"
                    x2="16"
                    y2="23"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <button
                onClick={handleSend}
                disabled={
                  (!inputValue.trim() && pendingFiles.length === 0) ||
                  inputDisabled
                }
                className="flex-none w-8 h-8 rounded flex items-center justify-center text-white transition-colors disabled:opacity-30"
                style={{ background: "#1b2a41" }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line
                    x1="22"
                    y1="2"
                    x2="11"
                    y2="13"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="22 2 15 22 11 13 2 9 22 2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <div
              className="hidden text-center text-[11px] mt-4 leading-relaxed sm:block"
              style={{ color: "#9aa0aa" }}
            >
              {ui.disclaimer}
            </div>
          </div>
        </div>
      </div>

      {/* New application confirmation */}
      {showNewChatDialog && (
        <div
          className="bf-new-app-backdrop fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: "rgba(27, 42, 65, 0.55)" }}
          onClick={() => setShowNewChatDialog(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bf-new-chat-title"
            className="bf-new-app-modal w-full max-w-[400px] rounded-xl p-5 md:p-6"
            style={{
              background: "#ffffff",
              borderTop: "4px solid #a9824f",
              boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              id="bf-new-chat-title"
              className="bf-new-app-title bf-serif text-[18px] font-medium"
              style={{ color: "#1b2a41" }}
            >
              {ui.newAppTitle}
            </div>
            <div
              className="bf-new-app-copy text-[13.5px] mt-2 leading-relaxed"
              style={{ color: "#6b6455" }}
            >
              {ui.newAppConfirm}
            </div>
            <div className="flex justify-end gap-2.5 mt-5">
              <button
                onClick={() => setShowNewChatDialog(false)}
                className="bf-new-app-cancel px-4 py-2 rounded-lg text-[13px] font-semibold"
                style={{
                  border: "1px solid #ddd2b8",
                  color: "#6b6455",
                  background: "#ffffff",
                }}
              >
                {ui.cancel}
              </button>
              <button
                autoFocus
                onClick={() => {
                  setShowNewChatDialog(false);
                  resetChat();
                }}
                className="bf-new-app-start px-4 py-2 rounded-lg text-[13px] font-semibold text-white"
                style={{ background: "#1b2a41" }}
              >
                {ui.startNew}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Borrower Login Modal */}
      <BorrowerLoginModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={handleLoginSuccess}
      />

      {/* User Application History Modal */}
      {showHistoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            className="w-full max-w-[560px] max-h-[85vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="text-xl">📋</span>
                <div>
                  <h3 className="text-[15px] font-bold text-slate-900">Your Loan Applications</h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {userMobile ? `Linked to +91 ${userMobile}` : "Application History"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 text-lg font-bold transition-colors cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingHistory ? (
                <div className="py-12 text-center text-slate-500 text-[13px]">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent mb-2"></div>
                  <div>Loading your applications…</div>
                </div>
              ) : validHistory.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-[13px]">
                  <div className="text-3xl mb-2">📂</div>
                  <div className="font-semibold text-slate-700">No applications found</div>
                  <p className="text-[12px] text-slate-400 mt-1 max-w-xs mx-auto">
                    You have not submitted any loan applications yet with this number.
                  </p>
                </div>
              ) : (
                validHistory.map((item: any) => {
                  const isCurrent = item.bfSessionId === sessionId;
                  return (
                    <div
                      key={item.bfSessionId}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isCurrent
                          ? "border-blue-500 bg-blue-50/40 shadow-xs ring-1 ring-blue-400"
                          : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-bold text-slate-800">
                          {item.bfLoanPurpose || "Loan Application"}
                        </span>
                        <span className="text-[14px] font-bold text-blue-700">
                          {item.bfRequestedLoanAmount != null
                            ? `₹${Number(item.bfRequestedLoanAmount).toLocaleString("en-IN")}`
                            : "Amount not set"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {(item.bfStage || "IN PROGRESS").replaceAll("_", " ")}
                        </span>
                        {item.bfCreatedAt && (
                          <span className="text-[11px] text-slate-400">
                            🕒 {new Date(item.bfCreatedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </span>
                        )}
                        {item.bfUtm && (
                          <span className="text-[9.5px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">
                            {item.bfUtm}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
                        <span className="text-[10px] text-slate-400 font-mono">
                          ID: {item.bfSessionId.slice(0, 8)}…
                        </span>
                        {isCurrent ? (
                          <span className="text-[11px] font-semibold text-blue-600 bg-blue-100 px-2.5 py-1 rounded-md">
                            Current Active Chat
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => loadPastSession(item.bfSessionId)}
                            className="px-3 py-1 rounded-md text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
                          >
                            Open Application →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setShowHistoryModal(false);
                  resetChat();
                }}
                className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-slate-700 border border-slate-300 hover:bg-white transition-colors cursor-pointer"
              >
                + New Application
              </button>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-1.5 rounded-lg text-[12px] font-semibold text-white bg-slate-800 hover:bg-slate-900 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
