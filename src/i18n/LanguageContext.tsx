import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type AppLanguage = "en" | "te";
const LANGUAGE_KEY = "oxyjourneys_language";
export const TELUGU_LOGO = "/telugu-oxyjourneys-logo.png";

const normalizeBrandName = (value: string) => value.replace(/OXY Journeys|OXY జర్నీస్/g, "OXYJOURNEYS");

const exact: Record<string, string> = {
  "How can we help you today?": "ఈ రోజు మేము మీకు ఎలా సహాయపడగలం?",
  "Tell us what you need. We’ll map it to the right people, services and opportunities across OXY Journeys.": "మీకు ఏమి కావాలో చెప్పండి. OXY జర్నీస్‌లో సరైన వ్యక్తులు, సేవలు, అవకాశాలతో మిమ్మల్ని కలుపుతాం.",
  "Tell us what you need help with…": "మీకు ఏ విషయంలో సహాయం కావాలో చెప్పండి…",
  "AI Dashboard": "AI డ్యాష్‌బోర్డ్", "My account": "నా ఖాతా",
  "Explore OXY Journeys": "OXY జర్నీస్‌ను అన్వేషించండి",
  "Life Journeys": "లైఫ్ జర్నీస్", "Life Journey": "లైఫ్ జర్నీ",
  "Navigate life’s stages": "జీవిత దశల్లో సరైన మార్గాన్ని కనుగొనండి",
  "Professions": "వృత్తులు", "Find the right people": "సరైన వ్యక్తులను కనుగొనండి",
  "Business Card": "బిజినెస్ కార్డ్", "Upload & get connected": "అప్‌లోడ్ చేసి కనెక్ట్ అవ్వండి",
  "New chat": "కొత్త చాట్", "Platform Journey": "ప్లాట్‌ఫారమ్ జర్నీ",
  "OXY Journeys AI": "OXY జర్నీస్ AI",
  "Ask anything to start your OXY Journey...": "మీ OXY జర్నీ ప్రారంభించడానికి ఏదైనా అడగండి…",
  "Choose a profession to meet the right people": "సరైన వ్యక్తులను కలవడానికి ఒక వృత్తిని ఎంచుకోండి",
  "Ask directly or choose a Life Journey or Platform Journey": "నేరుగా అడగండి లేదా లైఫ్ జర్నీ / ప్లాట్‌ఫారమ్ జర్నీని ఎంచుకోండి",
  "Let’s Start A Journey": "ఒక జర్నీని ప్రారంభిద్దాం",
  "Choose a helpful starting point, or describe what you need in your own words.": "సరైన ప్రారంభ ఎంపికను ఎంచుకోండి లేదా మీకు కావలసింది మీ మాటల్లో చెప్పండి.",
  "Popular starting point": "ప్రముఖ ప్రారంభ ఎంపిక", "Suggested prompt": "సూచించిన ప్రశ్న",
  "Listening… speak now. Tap the mic to stop, then edit if needed.": "వింటున్నాను… ఇప్పుడు మాట్లాడండి. ఆపడానికి మైక్ నొక్కండి; అవసరమైతే తర్వాత సవరించండి.",
  "OXY AI can make mistakes. Verify important financial or career information.": "OXY AI సమాధానాల్లో పొరపాట్లు ఉండవచ్చు. ముఖ్యమైన ఆర్థిక లేదా కెరీర్ సమాచారాన్ని ధృవీకరించండి.",
  "AI responses can contain mistakes. Verify important information.": "AI సమాధానాల్లో పొరపాట్లు ఉండవచ్చు. ముఖ్యమైన సమాచారాన్ని ధృవీకరించండి.",
  "Copy": "కాపీ", "Copied": "కాపీ అయింది", "Helpful": "ఉపయోగకరం",
  "Latest": "తాజాది", "Connect": "కనెక్ట్ అవ్వండి", "Connected": "కనెక్ట్ అయ్యారు",
  "Search": "వెతకండి", "Home": "హోమ్", "History": "చరిత్ర", "Profile": "ప్రొఫైల్",
  "Log out": "లాగ్ అవుట్", "Login": "లాగిన్", "Continue": "కొనసాగించండి",
  "Cancel": "రద్దు చేయండి", "Close": "మూసివేయండి", "Submit": "సమర్పించండి",
  "Upload": "అప్‌లోడ్ చేయండి", "Back": "వెనక్కి", "Loading…": "లోడ్ అవుతోంది…",
  "Loading OXY Journeys…": "OXY జర్నీస్ లోడ్ అవుతోంది…",
  "Start a new AI journey": "కొత్త AI జర్నీని ప్రారంభించండి", "Current AI journey": "ప్రస్తుత AI జర్నీ",
  "Journeys": "జర్నీస్", "Journey categories": "జర్నీ విభాగాలు", "Your activity": "మీ యాక్టివిటీ",
  "Chat History": "చాట్ చరిత్ర", "Partner Chats": "భాగస్వామి చాట్లు",
  "Business Card History": "బిజినెస్ కార్డ్ చరిత్ర", "Platforms": "ప్లాట్‌ఫారమ్‌లు",
  "Recent Chats": "ఇటీవలి చాట్లు", "Your conversations": "మీ సంభాషణలు",
  "Current chat": "ప్రస్తుత చాట్", "Current session": "ప్రస్తుత సెషన్",
  "Your chats with journey partners": "జర్నీ భాగస్వాములతో మీ చాట్లు",
  "No chat history yet.": "ఇంకా చాట్ చరిత్ర లేదు.", "No partner chats yet.": "ఇంకా భాగస్వామి చాట్లు లేవు.",
  "No matching life stages.": "సరిపోలే జీవిత దశలు లేవు.", "No matching professions.": "సరిపోలే వృత్తులు లేవు.",
  "No matching journeys.": "సరిపోలే జర్నీస్ లేవు.", "Loading journeys…": "జర్నీస్ లోడ్ అవుతున్నాయి…",
  "Signed in": "లాగిన్ అయ్యారు", "Not signed in": "లాగిన్ కాలేదు", "User": "వినియోగదారు",
  "Continue your journey": "మీ జర్నీని కొనసాగించండి", "YOUR CHAT IS SAFE": "మీ చాట్ సురక్షితం",
  "Login to keep this journey going": "ఈ జర్నీని కొనసాగించడానికి లాగిన్ అవ్వండి",
  "WhatsApp number": "WhatsApp నంబర్", "Mobile number": "మొబైల్ నంబర్",
  "OTP sent to": "OTP పంపబడింది", "Resend OTP": "OTP మళ్లీ పంపండి",
  "Verify & continue journey": "ధృవీకరించి జర్నీని కొనసాగించండి",
  "Sending OTP…": "OTP పంపుతోంది…", "Verifying…": "ధృవీకరిస్తోంది…",
  "Back to upload": "అప్‌లోడ్‌కు తిరిగి వెళ్లండి", "Upload another card": "మరొక కార్డ్ అప్‌లోడ్ చేయండి",
  "Start with your card": "మీ కార్డ్‌తో ప్రారంభించండి", "Drop your card here": "మీ కార్డ్‌ను ఇక్కడ వదలండి",
  "Ready to match": "మ్యాచింగ్‌కు సిద్ధం", "Remove": "తొలగించండి",
  "Finding your matches…": "మీ మ్యాచెస్‌ను కనుగొంటోంది…", "Find my matches": "నా మ్యాచెస్‌ను కనుగొనండి",
  "Student? Your student ID works too.": "విద్యార్థినా? మీ స్టూడెంట్ ID కూడా ఉపయోగించవచ్చు.",
  "HOW IT WORKS": "ఇది ఎలా పనిచేస్తుంది", "One card. Five possibilities.": "ఒక కార్డ్. ఐదు అవకాశాలు.",
  "Discover people relevant to your profession and business.": "మీ వృత్తి, వ్యాపారానికి సంబంధించిన వ్యక్తులను కనుగొనండి.",
  "Business card": "బిజినెస్ కార్డ్", "Relevant matches": "సంబంధిత మ్యాచెస్",
  "Up to 5 matches, subject to availability.": "అందుబాటును బట్టి గరిష్ఠంగా 5 మ్యాచెస్.",
  "One card. New possibilities.": "ఒక కార్డ్. కొత్త అవకాశాలు.",
  "What we read from your card": "మీ కార్డ్ నుంచి మేము చదివిన వివరాలు",
  "People matched from this card": "ఈ కార్డ్ ద్వారా సరిపోలిన వ్యక్తులు",
  "Birth": "జననం", "Childhood": "బాల్యం", "Youth": "యువత", "Health": "ఆరోగ్యం",
  "Wealth": "సంపద", "Ageing": "వృద్ధాప్యం", "Legacy": "వారసత్వం",
  "Birth & Early Life": "జననం మరియు బాల్య ప్రారంభ దశ", "birth & early life": "జననం మరియు బాల్య ప్రారంభ దశ",
  "Childhood & Education": "బాల్యం మరియు విద్య",
  "Youth & Career": "యువత & కెరీర్", "Work & Family": "ఉద్యోగం & కుటుంబం",
  "Health & Wellness": "ఆరోగ్యం & వెల్‌నెస్", "Wealth & Security": "సంపద & భద్రత",
  "Ageing & Retirement": "వృద్ధాప్యం & పదవీ విరమణ", "Legacy & Family Continuity": "వారసత్వం & కుటుంబ కొనసాగింపు",
  "Tell us what you need": "మీకు ఏమి కావాలో చెప్పండి", "Start my journey": "నా జర్నీని ప్రారంభించండి",
  "Suggested messages": "సూచించిన సందేశాలు", "Opens the matching Life Journey": "సరిపోలే లైఫ్ జర్నీని తెరుస్తుంది",
  "Opens the matching Profession": "సరిపోలే వృత్తిని తెరుస్తుంది",
  "I want to study abroad": "నేను విదేశాల్లో చదవాలనుకుంటున్నాను", "I am looking for a Doctor": "నేను వైద్యుడి కోసం చూస్తున్నాను",
  "I'm looking for a Doctor": "నేను వైద్యుడి కోసం చూస్తున్నాను", "I’m looking for a Doctor": "నేను వైద్యుడి కోసం చూస్తున్నాను",
  "I am looking for a home loan": "నేను గృహ రుణం కోసం చూస్తున్నాను",
  "I'm looking for home loan": "నేను గృహ రుణం కోసం చూస్తున్నాను", "I’m looking for home loan": "నేను గృహ రుణం కోసం చూస్తున్నాను",
  "Hi": "నమస్కారం", "hi": "నమస్కారం",
  "I need a CA to file my income tax returns": "నా ఆదాయపు పన్ను రిటర్న్స్ కోసం CA కావాలి",
  "Open journey menu": "జర్నీ మెనూ తెరవండి", "Start new journey": "కొత్త జర్నీ ప్రారంభించండి",
  "New journey": "కొత్త జర్నీ", "Search journeys": "జర్నీస్ వెతకండి", "Open journey sidebar": "జర్నీ సైడ్‌బార్ తెరవండి",
  "Close menu": "మెనూ మూసివేయండి", "Collapse sidebar": "సైడ్‌బార్‌ను కుదించండి", "Clear search": "వెతుకులాటను క్లియర్ చేయండి",
  "Search conversations": "సంభాషణలను వెతకండి", "Search life stages": "జీవిత దశలను వెతకండి",
  "Search professions": "వృత్తులను వెతకండి", "Search platforms or journeys": "ప్లాట్‌ఫారమ్‌లు లేదా జర్నీస్ వెతకండి",
  "Sidebar sections": "సైడ్‌బార్ విభాగాలు", "Journey types": "జర్నీ రకాలు", "History types": "చరిత్ర రకాలు",
  "Active now": "ఇప్పుడు యాక్టివ్", "Inactive": "యాక్టివ్‌లో లేదు", "Show less": "తక్కువ చూపించండి",
  "Account options": "ఖాతా ఎంపికలు", "Account": "ఖాతా", "Primary": "ప్రధాన నావిగేషన్",
  "Loading sign in…": "లాగిన్ లోడ్ అవుతోంది…", "Close login": "లాగిన్ మూసివేయండి", "OTP method": "OTP పద్ధతి",
  "You’ve reached the free chat limit. Verify your number here and continue in the same conversation — no page change, no restart.": "మీ ఉచిత చాట్ పరిమితి పూర్తైంది. మీ నంబర్‌ను ఇక్కడ ధృవీకరించి ఇదే సంభాషణలో కొనసాగండి — పేజీ మారదు, మళ్లీ ప్రారంభించాల్సిన అవసరం లేదు.",
  "WhatsApp OTP": "WhatsApp OTP", "SMS OTP": "SMS OTP",
  "WhatsApp OTP supports India and international numbers.": "WhatsApp OTP భారతదేశం మరియు అంతర్జాతీయ నంబర్లకు పనిచేస్తుంది.",
  "SMS OTP is currently for +91 Indian numbers.": "SMS OTP ప్రస్తుతం +91 భారతీయ నంబర్లకు మాత్రమే అందుబాటులో ఉంది.",
  "Change": "మార్చండి", "Your existing conversation stays with you after sign in.": "లాగిన్ అయిన తర్వాత కూడా మీ ప్రస్తుత సంభాషణ అలాగే ఉంటుంది.",
  "Conversations": "సంభాషణలు", "Close conversations": "సంభాషణలను మూసివేయండి", "Open conversations": "సంభాషణలను తెరవండి",
  "Suggested questions": "సూచించిన ప్రశ్నలు", "Copy response": "సమాధానాన్ని కాపీ చేయండి", "Marked helpful": "ఉపయోగకరంగా గుర్తించారు",
  "Helpful response": "ఉపయోగకరమైన సమాధానం", "Mark response as helpful": "సమాధానాన్ని ఉపయోగకరంగా గుర్తించండి",
  "Dismiss response error": "సమాధాన లోపాన్ని మూసివేయండి", "Attach files": "ఫైళ్లు జోడించండి", "Send message": "సందేశం పంపండి",
  "Enter to send · Shift + Enter for new line": "పంపడానికి Enter · కొత్త లైన్ కోసం Shift + Enter",
  "Copy code": "కోడ్ కాపీ చేయండి", "Copied!": "కాపీ అయింది!", "Open in a new tab": "కొత్త ట్యాబ్‌లో తెరవండి",
  "Open chat window": "చాట్ విండో తెరవండి", "Talk to your partner directly": "మీ భాగస్వామితో నేరుగా మాట్లాడండి",
  "OXY AI is preparing a response": "OXY AI సమాధానాన్ని సిద్ధం చేస్తోంది",
  "Meet people who move your work forward.": "మీ పనిని ముందుకు తీసుకెళ్లే వ్యక్తులను కలవండి.",
  "Share your details": "మీ వివరాలను పంచుకోండి", "Your saved matches": "మీ సేవ్ చేసిన మ్యాచెస్",
  "We’ll use your role and domain to find the right people.": "సరైన వ్యక్తులను కనుగొనడానికి మీ పాత్ర మరియు రంగాన్ని ఉపయోగిస్తాం.",
  "Your matches": "మీ మ్యాచెస్", "Read card": "కార్డ్ చదవడం", "Understand": "అర్థం చేసుకోవడం", "Find matches": "మ్యాచెస్ కనుగొనడం",
  "or click to browse · PNG, JPG, WebP or PDF · Max 5 MB": "లేదా ఫైల్ ఎంచుకోవడానికి క్లిక్ చేయండి · PNG, JPG, WebP లేదా PDF · గరిష్ఠం 5 MB",
  "A clear photo or PDF.": "స్పష్టమైన ఫోటో లేదా PDF.", "Your details do the introduction.": "మీ వివరాలే మీ పరిచయాన్ని అందిస్తాయి.",
  "People selected for your profile.": "మీ ప్రొఫైల్‌కు సరిపోలే వ్యక్తులు.", "You choose whom to connect with.": "ఎవరితో కనెక్ట్ అవ్వాలో మీరు ఎంచుకోండి.",
  "YOU SHARE": "మీరు పంచేది", "WE FIND": "మేము కనుగొనేది", "up to": "గరిష్ఠంగా",
  "Complete OXY Ecosystem": "పూర్తి OXY ఎకోసిస్టమ్", "Explore the OXY ecosystem": "OXY ఎకోసిస్టమ్‌ను అన్వేషించండి", "Open": "తెరవండి",
  "Loans": "లోన్స్", "From": "నుండి", "Apply for an OXYLoans loan": "OXYLoans లోన్‌కు దరఖాస్తు చేయండి",
  "Our primary business": "మా ప్రధాన వ్యాపారం", "Apply Now": "ఇప్పుడే దరఖాస్తు చేయండి",
  "to": "వరకు", "₹5,000 Crore": "₹5,000 కోట్లు", "Explore OXYJOURNEYS": "OXYJOURNEYSను అన్వేషించండి", "Explore OXY Global Ecosystem": "OXY గ్లోబల్ ఎకోసిస్టమ్‌ను అన్వేషించండి",
  "Show the OXY ecosystem link": "OXY ఎకోసిస్టమ్ లింక్‌ను చూపించండి",
  "OXY Global Ecosystem": "OXY గ్లోబల్ ఎకోసిస్టమ్", "Entry points": "ప్రవేశ మార్గాలు", "Access the OXY ecosystem": "OXY ఎకోసిస్టమ్‌ను యాక్సెస్ చేయండి",
  "UI-based journey": "UI ఆధారిత జర్నీ", "AI-based journey": "AI ఆధారిత జర్నీ", "Connect to the ecosystem": "ఎకోసిస్టమ్‌తో కనెక్ట్ అవ్వండి",
  "Where OXY began": "OXY ప్రారంభమైన చోటు", "Peer-to-peer lending through OxyLoans": "OxyLoans ద్వారా పీర్-టు-పీర్ లెండింగ్",
  "Provides the funds": "నిధులు అందిస్తుంది", "Individual lender": "వ్యక్తిగత లెండర్", "Lends money for an approved requirement.": "ఆమోదించిన అవసరానికి డబ్బు అందిస్తారు.",
  "P2P platform": "P2P ప్లాట్‌ఫారమ్", "Connects both parties for loans up to ₹10 lakh per PAN.": "ఒక్కో PANకు ₹10 లక్షల వరకు లోన్స్ కోసం రెండు పక్షాలను కలుపుతుంది.",
  "Receives and repays": "పొందుతుంది మరియు తిరిగి చెల్లిస్తుంది", "Individual borrower": "వ్యక్తిగత బారోవర్", "Receives the loan and repays as agreed.": "లోన్ పొంది ఒప్పందం ప్రకారం తిరిగి చెల్లిస్తారు.",
  "Expanding the lending ecosystem": "లెండింగ్ ఎకోసిస్టమ్ విస్తరణ", "OxyFinserv supports larger requirements": "పెద్ద అవసరాలకు OxyFinserv మద్దతు",
  "Requirements use a wider financing network.": "అవసరాలకు విస్తృత ఫైనాన్సింగ్ నెట్‌వర్క్ ఉపయోగించబడుతుంది.", "Larger requirement": "పెద్ద అవసరం",
  "For individuals and businesses needing more capital.": "ఎక్కువ మూలధనం అవసరమైన వ్యక్తులు మరియు వ్యాపారాల కోసం.", "Finance platform": "ఫైనాన్స్ ప్లాట్‌ఫారమ్",
  "Routes eligible requirements up to ₹5,000 crore.": "అర్హమైన అవసరాలను ₹5,000 కోట్ల వరకు సరైన మార్గంలో పంపిస్తుంది.", "Funding network": "ఫండింగ్ నెట్‌వర్క్",
  "Banks, NBFCs & institutions": "బ్యాంకులు, NBFCలు & సంస్థలు", "Suitable institutions provide the required capital.": "తగిన సంస్థలు అవసరమైన మూలధనాన్ని అందిస్తాయి.",
  "The people behind the ecosystem": "ఎకోసిస్టమ్ వెనుక ఉన్న వ్యక్తులు", "Five teams work together across OXY": "OXY అంతటా ఐదు టీమ్‌లు కలిసి పనిచేస్తాయి",
  "Lenders": "లెండర్స్", "Borrowers": "బారోవర్స్", "Partners": "భాగస్వాములు", "Advocates": "అడ్వకేట్స్", "Recovery Agents": "రికవరీ ఏజెంట్స్",
  "Specialist OXY ecosystems": "ప్రత్యేక OXY ఎకోసిస్టమ్‌లు", "Focused platforms for different requirements": "వివిధ అవసరాలకు ప్రత్యేక ప్లాట్‌ఫారమ్‌లు",
  "Real estate finance": "రియల్ ఎస్టేట్ ఫైనాన్స్", "Education finance": "ఎడ్యుకేషన్ ఫైనాన్స్", "Creator finance": "క్రియేటర్ ఫైనాన్స్",
  "Agriculture finance": "వ్యవసాయ ఫైనాన్స్", "Salaried finance": "ఉద్యోగుల ఫైనాన్స్", "Secured finance": "సెక్యూర్డ్ ఫైనాన్స్",
  "Across the group": "గ్రూప్ అంతటా", "Shared technology and talent": "ఉమ్మడి టెక్నాలజీ మరియు టాలెంట్",
  "Technology backbone": "టెక్నాలజీ ఆధారం", "People backbone": "వ్యక్తుల ఆధారం", "Builds shared digital systems and AI tools.": "ఉమ్మడి డిజిటల్ సిస్టమ్స్ మరియు AI టూల్స్ నిర్మిస్తుంది.",
  "Finds and manages talent across the group.": "గ్రూప్ అంతటా టాలెంట్‌ను కనుగొని నిర్వహిస్తుంది.",
  "Toll Free Helpline": "టోల్ ఫ్రీ హెల్ప్‌లైన్", "Quick Call Helpline": "త్వరిత కాల్ హెల్ప్‌లైన్",
  "Back to home": "హోమ్‌కు తిరిగి వెళ్లండి", "Back to dashboard": "డ్యాష్‌బోర్డ్‌కు తిరిగి వెళ్లండి",
  "Loading business cards...": "బిజినెస్ కార్డ్స్ లోడ్ అవుతున్నాయి...", "Retry": "మళ్లీ ప్రయత్నించండి", "No saved business cards yet.": "ఇంకా సేవ్ చేసిన బిజినెస్ కార్డ్స్ లేవు.",
  "View saved card and matches": "సేవ్ చేసిన కార్డ్ మరియు మ్యాచెస్ చూడండి",
  "Maternity, newborn care, nutrition, childcare and parenting support.": "మాతృత్వం, నవజాత శిశు సంరక్షణ, పోషణ, పిల్లల సంరక్షణ మరియు పేరెంటింగ్ సహాయం.",
  "Schools, EdTech, STEM, robotics, AI, sports, arts and counselling.": "పాఠశాలలు, EdTech, STEM, రోబోటిక్స్, AI, క్రీడలు, కళలు మరియు కౌన్సెలింగ్.",
  "Skills, study abroad, internships, career guidance, jobs and entrepreneurship.": "నైపుణ్యాలు, విదేశీ విద్య, ఇంటర్న్‌షిప్స్, కెరీర్ మార్గదర్శకం, ఉద్యోగాలు మరియు వ్యవస్థాపకత.",
  "Work, marriage, housing, mobility, insurance and family finance.": "ఉద్యోగం, వివాహం, గృహం, రవాణా, బీమా మరియు కుటుంబ ఆర్థిక వ్యవహారాలు.",
  "Hospitals, diagnostics, telemedicine, home healthcare, preventive health and wellness.": "హాస్పిటల్స్, డయాగ్నస్టిక్స్, టెలిమెడిసిన్, హోమ్ హెల్త్‌కేర్, నివారణ ఆరోగ్యం మరియు వెల్‌నెస్.",
  "Banking, insurance, investments, pensions, tax and succession planning.": "బ్యాంకింగ్, బీమా, పెట్టుబడులు, పెన్షన్లు, పన్ను మరియు వారసత్వ ప్రణాళిక.",
  "Senior living, elder care, home nursing, second careers and retirement planning.": "సీనియర్ లివింగ్, వృద్ధుల సంరక్షణ, హోమ్ నర్సింగ్, రెండవ కెరీర్ మరియు రిటైర్మెంట్ ప్రణాళిక.",
  "Wills, succession, family archives, digital legacy and philanthropy.": "వీలునామాలు, వారసత్వం, కుటుంబ ఆర్కైవ్స్, డిజిటల్ లెగసీ మరియు దాతృత్వం.",
  "Borrower, lender and partner journeys.": "బారోవర్, లెండర్ మరియు భాగస్వామి జర్నీస్.",
  "Property, fractional ownership and real-estate journeys.": "ప్రాపర్టీ, ఫ్రాక్షనల్ ఓనర్‌షిప్ మరియు రియల్ ఎస్టేట్ జర్నీస్.",
  "Gold, silver, customer, retail and partner journeys.": "బంగారం, వెండి, కస్టమర్, రిటైల్ మరియు భాగస్వామి జర్నీస్.",
  "Student, university, visa, consultant and finance journeys.": "విద్యార్థి, యూనివర్సిటీ, వీసా, కన్సల్టెంట్ మరియు ఫైనాన్స్ జర్నీస్.",
  "AI, business, learning, mentoring and co-founder journeys.": "AI, వ్యాపారం, లెర్నింగ్, మెంటరింగ్ మరియు కో-ఫౌండర్ జర్నీస్.",
  "Job seeker, mentor, freelancer, employer, recruiter and training journeys.": "జాబ్ సీకర్, మెంటర్, ఫ్రీలాన్సర్, ఎంప్లాయర్, రిక్రూటర్ మరియు ట్రైనింగ్ జర్నీస్.",
  "Proprietor": "ప్రొప్రైటర్", "Business": "వ్యాపారం", "Director": "డైరెక్టర్", "Doctor": "డాక్టర్",
  "Advocate": "అడ్వకేట్", "Managing Director": "మేనేజింగ్ డైరెక్టర్", "Engineer": "ఇంజనీర్",
  "Education": "విద్య", "Chartered Accountant": "చార్టర్డ్ అకౌంటెంట్", "Owner": "యజమాని",
  "Real Estate": "రియల్ ఎస్టేట్", "Home Maker": "హోమ్ మేకర్", "Managing Partner": "మేనేజింగ్ పార్ట్నర్",
  "Civil Engineer": "సివిల్ ఇంజనీర్", "Builder": "బిల్డర్", "Banking": "బ్యాంకింగ్",
  "Business Owner": "వ్యాపార యజమాని", "President": "ప్రెసిడెంట్",
  "I need guidance on available loan options": "అందుబాటులో ఉన్న లోన్ ఎంపికలపై నాకు మార్గదర్శకం కావాలి",
  "I want to explore study abroad opportunities": "విదేశీ విద్య అవకాశాలను తెలుసుకోవాలనుకుంటున్నాను",
  "I'm looking for an Advocate": "నేను అడ్వకేట్ కోసం చూస్తున్నాను",
  "I need guidance on maternity care and newborn health": "మాతృత్వ సంరక్షణ మరియు నవజాత శిశు ఆరోగ్యంపై మార్గదర్శకం కావాలి",
  "I'm planning to study abroad and need guidance": "విదేశాల్లో చదవాలని ప్లాన్ చేస్తున్నాను; మార్గదర్శకం కావాలి",
  "I need help choosing the right course and university": "సరైన కోర్స్ మరియు యూనివర్సిటీ ఎంపికలో సహాయం కావాలి",
  "I'm looking for education loan options to support my studies": "నా చదువులకు ఎడ్యుకేషన్ లోన్ ఎంపికలు కావాలి",
  "I need guidance on internships, job opportunities, and career planning": "ఇంటర్న్‌షిప్స్, ఉద్యోగ అవకాశాలు మరియు కెరీర్ ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I'm looking for a suitable life partner for marriage": "వివాహం కోసం సరైన జీవిత భాగస్వామిని వెతుకుతున్నాను",
  "I'm looking for a home loan to purchase a property": "ప్రాపర్టీ కొనడానికి హోమ్ లోన్ కావాలి",
  "I need guidance on savings and investment planning": "సేవింగ్స్ మరియు పెట్టుబడి ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I need guidance on retirement and financial planning": "రిటైర్మెంట్ మరియు ఆర్థిక ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I need assistance with wills and succession planning": "వీలునామా మరియు వారసత్వ ప్రణాళికలో సహాయం కావాలి",
};

const prefillExact: Record<string, string> = {
  "I need guidance on maternity care and newborn health": "మాతృత్వ సంరక్షణ మరియు నవజాత శిశు ఆరోగ్యంపై మార్గదర్శకం కావాలి",
  "I would like help planning baby essentials and nutrition": "శిశువుకు అవసరమైన వస్తువులు మరియు పోషణ ప్రణాళికలో సహాయం కావాలి",
  "I'm looking for childcare and parenting support": "పిల్లల సంరక్షణ మరియు పేరెంటింగ్ సహాయం కావాలి",
  "I need assistance finding a paediatrician and vaccination services": "పీడియాట్రిషన్ మరియు టీకా సేవలను కనుగొనడంలో సహాయం కావాలి",
  "I need guidance on preschool or school admissions for my child": "నా బిడ్డకు ప్రీస్కూల్ లేదా స్కూల్ అడ్మిషన్‌పై మార్గదర్శకం కావాలి",
  "I'm looking for STEM, robotics, or AI learning programs": "STEM, రోబోటిక్స్ లేదా AI లెర్నింగ్ ప్రోగ్రామ్‌లు కావాలి",
  "I would like to explore sports, arts, or counselling options": "క్రీడలు, కళలు లేదా కౌన్సెలింగ్ ఎంపికలను తెలుసుకోవాలనుకుంటున్నాను",
  "I'm looking for tutoring and extracurricular activities for my child": "నా బిడ్డకు ట్యూషన్ మరియు అదనపు కార్యక్రమాలు కావాలి",
  "I'm planning to study abroad and need guidance": "విదేశాల్లో చదవాలని ప్లాన్ చేస్తున్నాను; మార్గదర్శకం కావాలి",
  "I need help choosing the right course and university": "సరైన కోర్స్ మరియు యూనివర్సిటీ ఎంపికలో సహాయం కావాలి",
  "I'm looking for education loan options to support my studies": "నా చదువులకు ఎడ్యుకేషన్ లోన్ ఎంపికలు కావాలి",
  "I need guidance on internships, job opportunities, and career planning": "ఇంటర్న్‌షిప్స్, ఉద్యోగ అవకాశాలు మరియు కెరీర్ ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I'm looking for a suitable life partner for marriage": "వివాహం కోసం సరైన జీవిత భాగస్వామిని వెతుకుతున్నాను",
  "I would like to explore marriage or personal loan options": "మ్యారేజ్ లేదా పర్సనల్ లోన్ ఎంపికలను తెలుసుకోవాలనుకుంటున్నాను",
  "I'm looking for a home loan to purchase a property": "ప్రాపర్టీ కొనడానికి హోమ్ లోన్ కావాలి",
  "I need guidance on housing, insurance, and family financial planning": "గృహం, బీమా మరియు కుటుంబ ఆర్థిక ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I'm looking for healthcare services that meet my needs": "నా అవసరాలకు సరిపడే హెల్త్‌కేర్ సేవలు కావాలి",
  "I need guidance on preventive healthcare and wellness": "నివారణ ఆరోగ్యం మరియు వెల్‌నెస్‌పై మార్గదర్శకం కావాలి",
  "I would like to explore home healthcare and physiotherapy services": "హోమ్ హెల్త్‌కేర్ మరియు ఫిజియోథెరపీ సేవలను తెలుసుకోవాలనుకుంటున్నాను",
  "I'm looking to book diagnostic tests or a comprehensive health checkup": "డయాగ్నస్టిక్ టెస్టులు లేదా పూర్తి హెల్త్ చెకప్ బుక్ చేయాలనుకుంటున్నాను",
  "I need guidance on savings and investment planning": "సేవింగ్స్ మరియు పెట్టుబడి ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I would like to explore insurance and pension planning options": "బీమా మరియు పెన్షన్ ప్రణాళిక ఎంపికలను తెలుసుకోవాలనుకుంటున్నాను",
  "I'm looking for assistance with tax, succession, and wealth planning": "పన్ను, వారసత్వం మరియు సంపద ప్రణాళికలో సహాయం కావాలి",
  "I want to explore stable-return options and wealth preservation strategies": "స్థిరమైన రాబడి ఎంపికలు మరియు సంపద పరిరక్షణ మార్గాలను తెలుసుకోవాలనుకుంటున్నాను",
  "I need guidance on retirement and financial planning": "రిటైర్మెంట్ మరియు ఆర్థిక ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I'm looking for senior living and elder care services": "సీనియర్ లివింగ్ మరియు వృద్ధుల సంరక్షణ సేవలు కావాలి",
  "I would like to explore second-career opportunities and lifelong learning": "రెండవ కెరీర్ అవకాశాలు మరియు జీవితాంత విద్యను తెలుసుకోవాలనుకుంటున్నాను",
  "I'm looking for home nursing and medical assistance for elderly family members": "వృద్ధ కుటుంబ సభ్యులకు హోమ్ నర్సింగ్ మరియు వైద్య సహాయం కావాలి",
  "I need assistance with wills and succession planning": "వీలునామా మరియు వారసత్వ ప్రణాళికలో సహాయం కావాలి",
  "I would like to preserve family memories, records, and memoirs": "కుటుంబ జ్ఞాపకాలు, రికార్డులు మరియు స్మృతులను భద్రపరచాలనుకుంటున్నాను",
  "I'm looking for guidance on digital legacy and philanthropic planning": "డిజిటల్ లెగసీ మరియు దాతృత్వ ప్రణాళికపై మార్గదర్శకం కావాలి",
  "I need assistance with protecting and transferring family assets": "కుటుంబ ఆస్తుల రక్షణ మరియు బదిలీలో సహాయం కావాలి",
  "I'm looking for an Advocate": "నేను అడ్వకేట్ కోసం చూస్తున్నాను",
  "I need guidance on available loan options": "అందుబాటులో ఉన్న లోన్ ఎంపికలపై మార్గదర్శకం కావాలి",
  "I want to explore study abroad opportunities": "విదేశీ విద్య అవకాశాలను తెలుసుకోవాలనుకుంటున్నాను",
};

export function translatePrefill(message: string): string {
  const direct = prefillExact[message] || exact[message];
  if (direct) return direct;
  const value = message.toLowerCase();
  if (/gold|silver|jewel|mining|refiner/.test(value)) return "బంగారం మరియు వెండికి సంబంధించిన అవకాశాల గురించి తెలుసుకోవాలనుకుంటున్నాను";
  if (/property|real estate|flat|plot|builder|land|asset/.test(value)) return "ప్రాపర్టీ మరియు రియల్ ఎస్టేట్ అవకాశాల గురించి తెలుసుకోవాలనుకుంటున్నాను";
  if (/study|student|university|college|education|visa|scholarship/.test(value)) return "విద్య మరియు విదేశీ చదువుకు సంబంధించిన సహాయం కావాలి";
  if (/\bai\b|artificial intelligence|automate/.test(value)) return "AI అవకాశాలు మరియు నిపుణుల సహాయం గురించి తెలుసుకోవాలనుకుంటున్నాను";
  if (/job|career|resume|hire|recruit|freelanc|training/.test(value)) return "ఉద్యోగం మరియు కెరీర్ అవకాశాలకు సంబంధించిన సహాయం కావాలి";
  if (/loan|lend|borrow|nbfc|bank|financial|funding|recovery/.test(value)) return "లోన్స్ మరియు ఆర్థిక అవకాశాల గురించి తెలుసుకోవాలనుకుంటున్నాను";
  if (/doctor|health|medical|hospital/.test(value)) return "ఆరోగ్య సేవలు మరియు సరైన నిపుణుల సహాయం కావాలి";
  if (/advocate|legal|law|compliance/.test(value)) return "న్యాయ మరియు కంప్లయన్స్ సహాయం కావాలి";
  if (/business|company|startup|partner|customer|client|supplier|export/.test(value)) return "నా వ్యాపారానికి సరైన భాగస్వాములు మరియు అవకాశాలు కావాలి";
  return "ఈ ఎంపిక గురించి పూర్తి వివరాలు మరియు సరైన సహాయం కావాలి";
}

export function translateUiText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return value;
  let translated = exact[trimmed];
  if (!translated) {
    const patterns: Array<[RegExp, (...matches: string[]) => string]> = [
      [/^(\d+) messages$/, (_all, count) => `${count} సందేశాలు`],
      [/^More journeys \((\d+)\)$/, (_all, count) => `మరిన్ని జర్నీస్ (${count})`],
      [/^Signed in as (.+)$/, (_all, name) => `${name}గా లాగిన్ అయ్యారు`],
      [/^Get OTP via (.+)$/, (_all, method) => `${method} ద్వారా OTP పొందండి`],
      [/^Resend OTP in (\d+)s$/, (_all, seconds) => `${seconds} సెకన్లలో OTP మళ్లీ పంపండి`],
      [/^Enter (\d+)-digit OTP$/, (_all, count) => `${count} అంకెల OTP నమోదు చేయండి`],
      [/^Remove (.+)$/, (_all, name) => `${name} తొలగించండి`],
      [/^Open chat with (.+)$/, (_all, name) => `${name}తో చాట్ తెరవండి`],
      [/^Already connected with (.+)$/, (_all, name) => `${name}తో ఇప్పటికే కనెక్ట్ అయ్యారు`],
      [/^Connect with (.+)$/, (_all, name) => `${name}తో కనెక్ట్ అవ్వండి`],
      [/^Ask about (.+?)(?:\.\.\.|…)$/, (_all, topic) => `${translateUiText(topic)} గురించి అడగండి…`],
      [/^Welcome to (.+)$/, (_all, title) => `${translateUiText(title)}కు స్వాగతం`],
    ];
    for (const [pattern, render] of patterns) {
      const match = trimmed.match(pattern);
      if (match) { translated = render(...match); break; }
    }
  }
  translated ||= trimmed
    .replace(/OXY Journeys/g, "OXY జర్నీస్")
    .replace(/Platform Journeys/g, "ప్లాట్‌ఫారమ్ జర్నీస్")
    .replace(/Platform Journey/g, "ప్లాట్‌ఫారమ్ జర్నీ")
    .replace(/Life Journeys/g, "లైఫ్ జర్నీస్")
    .replace(/Life Journey/g, "లైఫ్ జర్నీ")
    .replace(/Journeys/g, "జర్నీస్").replace(/Journey/g, "జర్నీ")
    .replace(/journeys/g, "జర్నీస్").replace(/journey/g, "జర్నీ");
  translated = normalizeBrandName(translated);
  if (translated === trimmed) return value;
  const offset = value.indexOf(trimmed);
  return value.slice(0, offset) + translated + value.slice(offset + trimmed.length);
}

type LanguageState = { language: AppLanguage; isTelugu: boolean; setLanguage: (language: AppLanguage) => void; t: (en: string, te: string) => string };
const LanguageContext = createContext<LanguageState | null>(null);
const legacyTextState = new WeakMap<Text, { source: string; translated: string }>();
const legacyAttributeState = new WeakMap<Element, Map<string, { source: string; translated: string }>>();

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try { return localStorage.getItem(LANGUAGE_KEY) === "te" ? "te" : "en"; } catch { return "en"; }
  });
  const setLanguage = (next: AppLanguage) => { setLanguageState(next); try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* unavailable */ } };
  useEffect(() => { document.documentElement.lang = language === "te" ? "te" : "en"; document.body.dataset.language = language; }, [language]);
  const value = useMemo(() => ({ language, isTelugu: language === "te", setLanguage, t: (en: string, te: string) => language === "te" ? te : en }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() { const state = useContext(LanguageContext); if (!state) throw new Error("LanguageProvider is required"); return state; }

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  const next = language === "en" ? "te" : "en";
  return <button type="button" className="app-language-button" onClick={() => setLanguage(next)} aria-label={language === "en" ? "తెలుగులోకి మార్చండి" : "Switch to English"}>
    {language === "en" ? "తెలుగులో" : "English"}
  </button>;
}

export function LegacyUiTranslator() {
  const { language } = useLanguage();
  useEffect(() => {
    const excluded = (node: Node) => node.parentElement?.closest(".cb-markdown, .cb-message.user, .cb-person-copy, textarea, input, script, style, [data-no-auto-translate]");
    const visit = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        const node = root as Text; if (excluded(node)) return;
        const current = node.nodeValue || "", old = legacyTextState.get(node);
        const source = old && current === old.translated ? old.source : current;
        const translated = language === "te" ? translateUiText(source) : normalizeBrandName(source);
        legacyTextState.set(node, { source, translated }); if (current !== translated) node.nodeValue = translated; return;
      }
      if (!(root instanceof Element) || root.matches(".cb-markdown, .cb-message.user, .cb-person-copy, script, style, [data-no-auto-translate]") || root.closest(".cb-markdown, .cb-message.user, .cb-person-copy")) return;
      for (const attr of ["placeholder", "title", "aria-label"]) {
        if (!root.hasAttribute(attr)) continue;
        let map = legacyAttributeState.get(root); if (!map) { map = new Map(); legacyAttributeState.set(root, map); }
        const current = root.getAttribute(attr) || "", old = map.get(attr);
        const source = old && current === old.translated ? old.source : current;
        const translated = language === "te" ? translateUiText(source) : normalizeBrandName(source);
        map.set(attr, { source, translated }); if (current !== translated) root.setAttribute(attr, translated);
      }
      if (root instanceof HTMLImageElement && /oxyjourneys-logo/i.test(root.src)) {
        if (!root.dataset.englishLogo) root.dataset.englishLogo = root.getAttribute("src") || "";
        root.src = language === "te" ? TELUGU_LOGO : root.dataset.englishLogo;
        root.dataset.languageLogo = language;
        root.alt = "OXYJOURNEYS";
      }
      Array.from(root.childNodes).forEach(visit);
    };
    visit(document.body);
    const observer = new MutationObserver(records => records.forEach(record => record.type === "characterData" ? visit(record.target) : record.addedNodes.forEach(visit)));
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);
  return null;
}
