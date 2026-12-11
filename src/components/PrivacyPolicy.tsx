import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LOGO } from "../data/journeyData";
import { LanguageToggle, useLanguage } from "../i18n/LanguageContext";
import "./PrivacyPolicy.css";

const email = "support@askoxy.ai";
const updatedOn = "December 11, 2026";
const copy = {
  en: {
    back: "Back to OXYJOURNEYS", eyebrow: "Your information and choices", title: "Privacy Policy",
    updated: "Last updated", notice: "This policy covers OXYJOURNEYS life-stage, profession, platform, AI guidance, account, business-card, student, and shared-chat journeys. You can read it without signing in.",
    sections: [
      ["1. Who this policy covers", ["“OXYJOURNEYS,” “we,” and “our” refer to the OXYJOURNEYS service and the team operating it. Some journeys may connect you with a separate OXY service or an independent partner; their privacy notices may also apply."]],
      ["2. Information you provide", ["Journey prompts, messages, journey selections, and language preference; mobile or WhatsApp number, country code, OTP verification details, and account identifiers when you sign in; business-card images or PDFs and details extracted from them; student details such as name, email, role, and responsibilities; and messages in shared chats.", "Share only what is needed. Do not include passwords, payment-card details, government ID numbers, or another person’s sensitive information unless specifically requested and you are authorized to provide it."]],
      ["3. Information handled automatically", ["Browser storage may keep journey and sign-in state on your device. Account identifiers and authentication tokens may be saved when you sign in. A temporary device identifier may be used for OTP verification. Your browser and website host may process technical and security information needed to deliver the site."]],
      ["4. How we use information", ["To answer prompts and provide requested AI guidance; verify accounts and maintain sessions; retrieve journey history; process business cards or student details when requested; enable shared chats and requested connections; protect and improve the service; and meet legal obligations or handle support requests."]],
      ["5. When information is shared", ["Information submitted to a journey is sent to providers that operate the OXYJOURNEYS website, APIs, AI responses, account verification, and file processing. Information needed for a connection or shared chat may be shown or sent to its participants. Provider practices are governed by their applicable terms.", "We may disclose information to protect people or the service, respond to lawful requests, or establish or defend legal claims."]],
      ["6. Retention and security", ["Journey messages, account records, uploads, and related records may be retained as needed for the stated purposes, account history, security, or legal requirements. Exact periods depend on the system and journey. We use safeguards appropriate to operating the service, but no internet transmission or storage method is completely secure.", "Sign out on shared devices and clear browser storage if you do not want account or session state to remain there."]],
      ["7. Your choices and privacy requests", ["You choose what to include in prompts and uploads and may stop using a journey at any time. To request access to, correction or deletion of information, or to raise a privacy concern, email {{email}}. Describe the journey and provide enough information to locate the record. Do not email passwords, OTPs, or full payment credentials. We may verify your identity and retain information where legally required."]],
      ["8. Children and family journeys", ["Some journeys discuss childhood, education, health, or family support and are intended for adults planning those services. A parent or lawful guardian should provide a child’s information only when authorized and only to the extent needed."]],
      ["9. Other services and updates", ["Other websites and services follow their own privacy practices. We may update this policy as journeys or requirements change. Material changes will be posted here; the date above shows the latest revision."]],
      ["10. Contact us", ["For privacy questions, correction or deletion requests, or complaints, contact OXYJOURNEYS support at {{email}}."]]
    ],
    footer: "Privacy Policy"
  },
  te: {
    back: "OXYJOURNEYS‌కు తిరిగి వెళ్లండి", eyebrow: "మీ సమాచారం, మీ ఎంపికలు", title: "గోప్యతా విధానం",
    updated: "చివరిగా నవీకరించిన తేదీ", notice: "ఈ విధానం OXYJOURNEYS జీవిత దశ, వృత్తి, ప్లాట్‌ఫారమ్, AI మార్గదర్శనం, ఖాతా, బిజినెస్ కార్డ్, విద్యార్థి మరియు భాగస్వామ్య చాట్ జర్నీలకు వర్తిస్తుంది. సైన్ ఇన్ చేయకుండానే దీన్ని చదవవచ్చు.",
    sections: [
      ["1. ఈ విధానం ఎవరికి వర్తిస్తుంది", ["“OXYJOURNEYS,” “మేము,” “మా” అంటే OXYJOURNEYS సేవ మరియు దాన్ని నిర్వహించే బృందం. కొన్ని జర్నీలు మిమ్మల్ని వేరే OXY సేవకు లేదా స్వతంత్ర భాగస్వామికి అనుసంధానించవచ్చు; వారి గోప్యతా విధానాలు కూడా వర్తించవచ్చు."]],
      ["2. మీరు అందించే సమాచారం", ["జర్నీ ప్రశ్నలు, సందేశాలు, ఎంపికలు, భాష; సైన్ ఇన్ సమయంలో మొబైల్ లేదా WhatsApp నంబర్, దేశ కోడ్, OTP ధృవీకరణ మరియు ఖాతా వివరాలు; అప్‌లోడ్ చేసే బిజినెస్ కార్డ్ చిత్రం లేదా PDF, అందులోని వివరాలు; పేరు, ఇమెయిల్, పాత్ర, బాధ్యతలు వంటి విద్యార్థి వివరాలు; భాగస్వామ్య చాట్ సందేశాలు.", "మీ అభ్యర్థనకు అవసరమైన సమాచారాన్ని మాత్రమే పంచుకోండి. ప్రత్యేకంగా అడగకపోతే పాస్‌వర్డ్‌లు, చెల్లింపు కార్డ్ వివరాలు, ప్రభుత్వ గుర్తింపు సంఖ్యలు లేదా ఇతరుల సున్నితమైన సమాచారాన్ని ఇవ్వవద్దు."]],
      ["3. స్వయంచాలకంగా నిర్వహించే సమాచారం", ["మీ పరికరంలో జర్నీ మరియు సైన్-ఇన్ స్థితిని గుర్తుంచుకోవడానికి బ్రౌజర్ నిల్వ ఉపయోగించవచ్చు. సైన్ ఇన్ చేసినప్పుడు ఖాతా వివరాలు, ధృవీకరణ టోకెన్లు సేవ్ కావచ్చు. OTP ధృవీకరణకు తాత్కాలిక పరికర గుర్తింపు సంఖ్యను ఉపయోగించవచ్చు. వెబ్‌సైట్‌ను అందించడానికి అవసరమైన సాంకేతిక, భద్రతా సమాచారాన్ని బ్రౌజర్ లేదా హోస్ట్ నిర్వహించవచ్చు."]],
      ["4. సమాచారాన్ని ఎలా ఉపయోగిస్తాము", ["మీ ప్రశ్నలకు సమాధానం, AI మార్గదర్శనం ఇవ్వడానికి; ఖాతా ధృవీకరణ, సెషన్ నిర్వహణ, జర్నీ చరిత్ర చూపడానికి; మీరు కోరినప్పుడు కార్డ్ లేదా విద్యార్థి వివరాలు ప్రాసెస్ చేయడానికి; భాగస్వామ్య చాట్ లేదా అనుసంధానం కల్పించడానికి; సేవ భద్రత, మెరుగుదల కోసం; చట్టపరమైన బాధ్యతలు, మద్దతు అభ్యర్థనలు నిర్వహించడానికి."]],
      ["5. సమాచారం ఎప్పుడు పంచుకుంటాము", ["OXYJOURNEYS వెబ్‌సైట్, APIలు, AI సమాధానాలు, ఖాతా ధృవీకరణ, ఫైల్ ప్రాసెసింగ్ నిర్వహించే ప్రదాతలకు మీరు సమర్పించిన సమాచారం పంపబడుతుంది. మీరు కోరిన అనుసంధానం లేదా భాగస్వామ్య చాట్‌కు అవసరమైన సమాచారం సంబంధిత వ్యక్తులకు చూపవచ్చు లేదా పంపవచ్చు. ఆ ప్రదాతల విధానాలకు వారి నిబంధనలు వర్తిస్తాయి.", "వ్యక్తులు లేదా సేవను రక్షించడానికి, చట్టబద్ధమైన అభ్యర్థనలకు స్పందించడానికి లేదా చట్టపరమైన హక్కులను రక్షించడానికి సమాచారాన్ని వెల్లడించవచ్చు."]],
      ["6. నిల్వ మరియు భద్రత", ["జర్నీ సందేశాలు, ఖాతా రికార్డులు, అప్‌లోడ్‌లు, సంబంధిత సమాచారం పేర్కొన్న ప్రయోజనాలు, ఖాతా చరిత్ర, భద్రత లేదా చట్టపరమైన అవసరాల కోసం అవసరమైనంతకాలం నిల్వ ఉండవచ్చు. ఖచ్చితమైన వ్యవధి వ్యవస్థ, జర్నీపై ఆధారపడి ఉంటుంది. తగిన భద్రతా చర్యలు ఉపయోగిస్తాము; అయినా ఇంటర్నెట్‌లో పంపే లేదా నిల్వ చేసే సమాచారం పూర్తిగా సురక్షితం అని హామీ ఇవ్వలేము.", "ఇతరులతో పంచుకునే పరికరాల్లో సైన్ అవుట్ చేయండి. ఆ పరికరంలో ఖాతా లేదా సెషన్ ఉండకూడదంటే బ్రౌజర్ నిల్వను క్లియర్ చేయండి."]],
      ["7. మీ ఎంపికలు, గోప్యతా అభ్యర్థనలు", ["సందేశాలు, అప్‌లోడ్‌లలో ఏమి ఇవ్వాలో మీరు ఎంచుకోవచ్చు; ఎప్పుడైనా జర్నీని ఆపవచ్చు. మీ సమాచారాన్ని చూడటం, సరిచేయటం, తొలగించటం లేదా గోప్యతా సమస్యను తెలియజేయటానికి {{email}} కు ఇమెయిల్ చేయండి. సంబంధిత జర్నీని, రికార్డు గుర్తించేందుకు సరిపడా వివరాలను ఇవ్వండి. పాస్‌వర్డ్, OTP లేదా పూర్తి చెల్లింపు వివరాలను ఇమెయిల్ చేయవద్దు. చర్యకు ముందు మీ గుర్తింపును నిర్ధారించవచ్చు; చట్టం కోరితే సమాచారాన్ని నిల్వ చేయవచ్చు."]],
      ["8. పిల్లలు, కుటుంబ జర్నీలు", ["కొన్ని జర్నీలు బాల్యం, విద్య, ఆరోగ్యం లేదా కుటుంబ సహాయం గురించి ఉంటాయి; ఆ సేవలను ప్రణాళిక చేసే పెద్దల కోసం ఉద్దేశించబడ్డాయి. తల్లిదండ్రులు లేదా చట్టబద్ధ సంరక్షకులు అనుమతి ఉన్నప్పుడే పిల్లల సమాచారాన్ని, అవసరమైన మేరకే అందించాలి."]],
      ["9. ఇతర సేవలు, విధాన మార్పులు", ["ఇతర వెబ్‌సైట్‌లు, సేవలకు వాటి స్వంత గోప్యతా విధానాలు వర్తిస్తాయి. జర్నీలు లేదా అవసరాలు మారినప్పుడు ఈ విధానాన్ని నవీకరించవచ్చు. ముఖ్యమైన మార్పులను ఇక్కడ ప్రచురిస్తాము; పైనున్న తేదీ తాజా సవరణను సూచిస్తుంది."]],
      ["10. మమ్మల్ని సంప్రదించండి", ["గోప్యతా ప్రశ్నలు, సమాచారం సవరణ లేదా తొలగింపు అభ్యర్థనలు, ఫిర్యాదుల కోసం OXYJOURNEYS మద్దతు బృందానికి {{email}} వద్ద రాయండి."]]
    ],
    footer: "గోప్యతా విధానం"
  }
} as const;

function renderEmail(text: string) {
  return text.split("{{email}}").map((part, index, all) => (
    <span key={index}>{part}{index < all.length - 1 && <a href={"mailto:" + email}>{email}</a>}</span>
  ));
}

export default function PrivacyPolicy() {
  const { language } = useLanguage();
  const content = copy[language === "te" ? "te" : "en"];
  return (
    <div className="privacy-page">
      <header className="privacy-header">
        <a className="privacy-brand" href="/" aria-label="OXYJOURNEYS home"><img src={LOGO} alt="OXYJOURNEYS" /></a>
        <div className="privacy-header-actions">
          <LanguageToggle />
          <a className="privacy-back" href="/"><ArrowLeft size={16} aria-hidden="true" /> {content.back}</a>
        </div>
      </header>
      <main className="privacy-main" lang={language}>
        <div className="privacy-heading">
          <span className="privacy-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
          <p className="privacy-eyebrow">{content.eyebrow}</p>
          <h1>{content.title}</h1>
          <p className="privacy-updated">{content.updated}: {updatedOn}</p>
        </div>
        <div className="privacy-notice">{content.notice}</div>
        <article className="privacy-content">
          {content.sections.map(([title, paragraphs]) => (
            <section key={title}>
              <h2>{title}</h2>
              {paragraphs.map((paragraph) => <p key={paragraph}>{renderEmail(paragraph)}</p>)}
            </section>
          ))}
        </article>
      </main>
      <footer className="privacy-footer"><a href="/">OXYJOURNEYS</a><span aria-hidden="true">·</span>{content.footer}</footer>
    </div>
  );
}
