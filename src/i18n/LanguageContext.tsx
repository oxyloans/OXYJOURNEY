import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type AppLanguage = "en" | "te";
const LANGUAGE_KEY = "oxyjourneys_language";
export const TELUGU_LOGO = "/telugu-oxyjourneys-logo.png";

const normalizeBrandName = (value: string) => value.replace(/OXY Journeys|OXY జర్నీస్|OxyJourneys|Oxyజర్నీస్|OXY JOURNEYS/g, "OXYJOURNEYS");

const exact: Record<string, string> = {
  "Every journey, one AI partner": "ప్రతి జర్నీకి ఒక AI భాగస్వామి",
  "Every piece of gold has a story": "ప్రతి బంగారు ముక్కకు ఒక కథ ఉంటుంది", "Gold is not just an ornament. It’s a life-saving instrument.": "బంగారం కేవలం ఆభరణం కాదు. అది జీవితాన్ని కాపాడే సాధనం.", "Tell my story": "నా కథ చెప్పండి", "My gold story": "నా బంగారు కథ",
  "Gold At Home.": "ఇంట్లో బంగారం.", "Help In One Day.": "ఒక రోజులో సహాయం.", "Mother’s Gold.": "అమ్మ బంగారం.", "Father’s Treatment.": "నాన్న చికిత్స.", "Wife’s Gold.": "భార్య బంగారం.", "Family’s New Home.": "కుటుంబానికి కొత్త ఇల్లు.",
  "Family Gold.": "కుటుంబ బంగారం.", "Family Honour Saved.": "కుటుంబ గౌరవం కాపాడబడింది.", "Business Profit.": "వ్యాపార లాభం.", "Gold Savings.": "బంగారు పొదుపు.", "Grandmother’s Bangles.": "అమ్మమ్మ గాజులు.", "Grandson’s Education.": "మనవడి విద్య.",
  "Daughter’s Wedding.": "కూతురి వివాహం.", "Every Month 1 Gram.": "ప్రతి నెల 1 గ్రాము.", "Daughter’s Future Safe.": "కూతురి భవిష్యత్తు భద్రం.", "First Salary.": "మొదటి జీతం.", "First Gold Coin.": "మొదటి బంగారు నాణెం.",
  "Namaste": "నమస్కారం", "Which piece of gold is your story about, and who gave it to you?": "మీ కథ ఏ బంగారు ఆభరణం గురించి? దాన్ని మీకు ఎవరు ఇచ్చారు?",
  "How did this gold help you?": "ఈ బంగారం మీకు ఎలా సహాయపడింది?", "How did you feel at that moment?": "ఆ సమయంలో మీకు ఎలా అనిపించింది?", "What happened next?": "తర్వాత ఏమి జరిగింది?",
  "My mother's bangles, given to me": "నా తల్లి ఇచ్చిన గాజులు", "My mother's bangles, given to me…": "నా తల్లి ఇచ్చిన గాజులు…", "My wedding chain, from": "నా వివాహ గొలుసు, ఇచ్చిన వారు", "My wedding chain, from…": "నా వివాహ గొలుసు, ఇచ్చిన వారు…", "My first earrings, a gift from": "నా మొదటి చెవిపోగులు, బహుమతిగా ఇచ్చిన వారు", "My first earrings, a gift from…": "నా మొదటి చెవిపోగులు, బహుమతిగా ఇచ్చిన వారు…",
  "New story": "కొత్త కథ", "Community posts": "కమ్యూనిటీ పోస్టులు", "My posts": "నా పోస్టులు", "You haven’t posted a story yet.": "మీరు ఇంకా కథను పోస్ట్ చేయలేదు.",
  "Sign in to see your history": "మీ చరిత్రను చూడటానికి లాగిన్ అవ్వండి", "Back to home": "హోమ్‌కు తిరిగి వెళ్లండి", "Your gold story": "మీ బంగారు కథ",
  "Tell me about your gold…": "మీ బంగారం గురించి చెప్పండి…", "Write your answer": "మీ సమాధానం రాయండి", "Your answer": "మీ సమాధానం",
  "Sign in to share your gold story with the community.": "మీ బంగారు కథను కమ్యూనిటీతో పంచుకోవడానికి లాగిన్ అవ్వండి.", "Sign in to continue": "కొనసాగించడానికి లాగిన్ అవ్వండి",
  "Sign in to upload your photo and share your story with the community.": "మీ ఫోటోను అప్‌లోడ్ చేసి కథను కమ్యూనిటీతో పంచుకోవడానికి లాగిన్ అవ్వండి.",
  "Choose a photo that expresses what this experience meant to you.": "ఈ అనుభవం మీకు ఏమి అర్థమో తెలిపే ఫోటోను ఎంచుకోండి.",
  "See the Stories page for inspiration (opens in a new tab)": "ప్రేరణ కోసం కథల పేజీని చూడండి (కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది)",
  "Reading photo…": "ఫోటోను చదువుతోంది…", "Change photo": "ఫోటో మార్చండి", "Upload a photo that tells your story": "మీ కథను చెప్పే ఫోటోను అప్‌లోడ్ చేయండి",
  "Drop it here or click to browse. JPG, PNG or WebP, up to 10 MB. Use a photo you have permission to share.": "ఇక్కడ వదలండి లేదా బ్రౌజ్ చేయడానికి క్లిక్ చేయండి. JPG, PNG లేదా WebP, గరిష్ఠంగా 10 MB. పంచుకోవడానికి అనుమతి ఉన్న ఫోటోను ఉపయోగించండి.",
  "Give your story a title": "మీ కథకు శీర్షిక ఇవ్వండి", "Story summary · review and edit before posting": "కథ సారాంశం · పోస్ట్ చేయడానికి ముందు పరిశీలించి సవరించండి",
  "Your story and photo will appear in Posts for the community to read.": "కమ్యూనిటీ చదవడానికి మీ కథ మరియు ఫోటో పోస్టుల్లో కనిపిస్తాయి.", "Post": "పోస్ట్ చేయండి", "All posts": "అన్ని పోస్టులు",
  "Your story is posted.": "మీ కథ పోస్ట్ చేయబడింది.", "No matching posts": "సరిపోలే పోస్టులు లేవు", "Previous": "మునుపటి", "Next": "తదుపరి", "Page": "పేజీ",
  "Save this chat before starting a new one?": "కొత్త చాట్ ప్రారంభించే ముందు ఈ చాట్‌ను సేవ్ చేయాలా?", "Continue story": "కథను కొనసాగించండి", "Discard and start new": "వదిలి కొత్తది ప్రారంభించండి", "Saving…": "సేవ్ చేస్తోంది…", "Save chat and start new": "చాట్‌ను సేవ్ చేసి కొత్తది ప్రారంభించండి",
  "Stories": "కథలు", "Posts": "పోస్టులు", "Privacy Policy": "గోప్యతా విధానం", "Sign In": "లాగిన్", "My account": "నా ఖాతా", "Log out": "లాగ్ అవుట్",
  "Sponsored by": "స్పాన్సర్ చేసినవారు", "Share Your": "మీ", "Gold Story": "బంగారు కథ", "How Gold Helped You In Life?": "జీవితంలో బంగారం మీకు ఎలా సహాయపడింది?",
  "Share My Story": "నా కథను పంచుకోండి", "Read Stories": "కథలు చదవండి", "Write your memory": "మీ జ్ఞాపకాన్ని రాయండి", "Add photo": "ఫోటో జోడించండి", "See it in posts": "పోస్టుల్లో చూడండి",
  "Do you remember?": "మీకు గుర్తుందా?", "Tell this story": "ఈ కథ చెప్పండి", "Our Matchmaking Engine": "మా మ్యాచ్‌మేకింగ్ ఇంజిన్",
  "DO YOU REMEMBER?": "మీకు గుర్తుందా?", "Which piece of gold would you never part with?": "మీరు ఎప్పటికీ వదులుకోలేని బంగారం ఏది?", "The gold I would never part with": "నేను ఎప్పటికీ వదులుకోని బంగారం",
  "Did gold ever help your family through a hard time?": "కష్ట సమయంలో బంగారం మీ కుటుంబానికి ఎప్పుడైనా సహాయపడిందా?", "When gold helped my family": "బంగారం నా కుటుంబానికి సహాయం చేసినప్పుడు",
  "Who gave you your very first gold gift?": "మీకు మొదటి బంగారు బహుమతిని ఎవరు ఇచ్చారు?", "My first gold gift": "నా మొదటి బంగారు బహుమతి",
  "Did gold ever help you chase a dream?": "మీ కలను సాధించడంలో బంగారం ఎప్పుడైనా సహాయపడిందా?", "The gold behind my dream": "నా కల వెనుక ఉన్న బంగారం",
  "Doctor – Patient": "డాక్టర్ – రోగి", "Employee – Employer": "ఉద్యోగి – యజమాని", "Lender – Borrower": "రుణదాత – రుణగ్రహీత", "Buyer – Seller": "కొనుగోలుదారు – విక్రేత", "Business Card – Lead": "బిజినెస్ కార్డ్ – లీడ్",
  "Loading OXYJOURNEYS…": "OXYJOURNEYS లోడ్ అవుతోంది…",
  "Users": "వినియోగదారులు", "Search by name or journey": "పేరు లేదా జర్నీ ఆధారంగా వెతకండి", "Clear search": "వెతుకులాటను తొలగించండి",
  "No matching users": "సరిపోలే వినియోగదారులు లేరు", "No users yet": "ఇంకా వినియోగదారులు లేరు",
  "Try a different search.": "మరొక పదంతో వెతకండి.", "Users matched to you will appear here.": "మీకు సరిపోలిన వినియోగదారులు ఇక్కడ కనిపిస్తారు.",
  "Anonymous": "పేరు తెలియని వ్యక్తి", "General Journey": "సాధారణ జర్నీ", "Open live chat": "ప్రత్యక్ష చాట్ తెరవండి",
  "CHAT HISTORY": "చాట్ చరిత్ర", "← Users": "← వినియోగదారులు", "Write a reply": "సమాధానం రాయండి",
  "Send": "పంపండి", "Live": "ప్రత్యక్షం", "Loading messages…": "సందేశాలు లోడ్ అవుతున్నాయి…",
  "Direct conversation after matching": "సరిపోలిన తర్వాత నేరుగా జరిగిన సంభాషణ",
  "Could not load chat history.": "చాట్ చరిత్ర లోడ్ కాలేదు.", "Could not load users.": "వినియోగదారులను లోడ్ చేయలేకపోయాం.",
  "Could not send. Try again.": "పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి.",
  "No matching conversations": "సరిపోలే సంభాషణలు లేవు", "Your chats will appear here": "మీ చాట్లు ఇక్కడ కనిపిస్తాయి",
  "Try a person’s name or journey.": "వ్యక్తి పేరు లేదా జర్నీతో వెతకండి.", "Open your conversation link from WhatsApp to begin.": "ప్రారంభించడానికి WhatsAppలో వచ్చిన సంభాషణ లింక్‌ను తెరవండి.",
  "Journey participant": "జర్నీ పాల్గొనే వ్యక్తి", "Start this conversation": "ఈ సంభాషణను ప్రారంభించండి",
  "Your shared journey": "మీ భాగస్వామ్య జర్నీ", "Load more chats": "మరిన్ని చాట్లు లోడ్ చేయండి",
  "← Chats": "← చాట్లు", "Open chat ↗": "చాట్ తెరవండి ↗", "Starting…": "ప్రారంభిస్తోంది…",
  "Start another conversation": "మరొక సంభాషణను ప్రారంభించండి",
  "Search conversations": "సంభాషణలను వెతకండి", "Search people or journeys": "వ్యక్తులు లేదా జర్నీస్‌ను వెతకండి",
  "Loading conversations": "సంభాషణలు లోడ్ అవుతున్నాయి",
  "Unable to load your conversations.": "మీ సంభాషణలను లోడ్ చేయలేకపోయాం.",
  "Unable to load more chats.": "మరిన్ని చాట్లను లోడ్ చేయలేకపోయాం.",
  "Unable to start a conversation.": "సంభాషణను ప్రారంభించలేకపోయాం.",

  "YOUR CONNECTIONS": "మీ కనెక్షన్లు", "Explore Journeys ↗": "జర్నీస్‌ను అన్వేషించండి ↗",
  "Pick up where you left off.": "ఆపిన చోటు నుంచి కొనసాగించండి.", "Your conversations, together.": "మీ సంభాషణలన్నీ ఒకే చోట.",
  "Sign in to see every journey you share with your journey partners.": "జర్నీ భాగస్వాములతో మీ సంభాషణలన్నీ చూడటానికి లాగిన్ అవ్వండి.",
  "Sign in": "లాగిన్ అవ్వండి", "ROOM FOR YOUR NEXT STEP": "మీ తదుపరి అడుగుకు చోటు",
  "One connection.": "ఒక కనెక్షన్.", "Many journeys.": "ఎన్నో జర్నీస్.",
  "Choose a conversation to pick up where you left off. Each conversation keeps its own messages, so you can explore a new journey with the same person.": "ఆపిన చోటు నుంచి కొనసాగించడానికి ఒక సంభాషణను ఎంచుకోండి. ప్రతి సంభాషణలో దాని సందేశాలు ఉంటాయి; అదే వ్యక్తితో కొత్త జర్నీని కూడా అన్వేషించవచ్చు.",
  "Your people. Your journeys. Your conversations.": "మీ వ్యక్తులు. మీ జర్నీస్. మీ సంభాషణలు.",
  "Matched users": "సరిపోలిన వినియోగదారులు", "Search users": "వినియోగదారులను వెతకండి",
  "No partner ID found. Please open this page using the link sent to you on WhatsApp.": "భాగస్వామి ID కనుగొనబడలేదు. WhatsAppలో మీకు పంపిన లింక్ ద్వారా ఈ పేజీని తెరవండి.",
  "User conversation": "వినియోగదారు సంభాషణ", "Select a user": "ఒక వినియోగదారుని ఎంచుకోండి", "to view your chat.": "మీ చాట్ చూడటానికి.",
  "See the direct conversation you had with each matched user after connecting on OXY Journey.": "OXYJOURNEYSలో కనెక్ట్ అయిన ప్రతి వినియోగదారుతో మీ నేరుగా జరిగిన సంభాషణను చూడండి.",
  "Lead unavailable": "లీడ్ అందుబాటులో లేదు", "This lead link is incomplete.": "ఈ లీడ్ లింక్ అసంపూర్ణంగా ఉంది.",
  "Refresh chats": "చాట్లను రిఫ్రెష్ చేయండి", "Selected conversation": "ఎంచుకున్న సంభాషణ",
  "Admin Portal": "అడ్మిన్ పోర్టల్", "Username": "వినియోగదారు పేరు", "Password": "పాస్‌వర్డ్",
  "Show password": "పాస్‌వర్డ్ చూపించండి", "Remember this device": "ఈ పరికరాన్ని గుర్తుంచుకోండి", "Sign In": "లాగిన్ అవ్వండి",
  "Total Sessions": "మొత్తం సెషన్లు", "In Progress": "కొనసాగుతున్నవి", "Submitted": "సమర్పించినవి", "High Risk": "అధిక ప్రమాదం",
  "Refresh": "రిఫ్రెష్ చేయండి", "All": "అన్నీ", "Salaried": "ఉద్యోగి", "Student": "విద్యార్థి", "Business": "వ్యాపారం",
  "Select a session to view transcript and documents": "సంభాషణ మరియు పత్రాలు చూడటానికి సెషన్‌ను ఎంచుకోండి",
  "Unnamed session": "పేరు లేని సెషన్", "No phone yet": "ఇంకా ఫోన్ నంబర్ లేదు",
  "HIGH": "అధికం", "MEDIUM": "మధ్యస్థం", "LOW": "తక్కువ", "SUBMITTED": "సమర్పించబడింది",
  "SALARIED": "ఉద్యోగి", "STUDENT": "విద్యార్థి", "SELF EMPLOYED": "స్వయం ఉపాధి", "UNEMPLOYED": "ఉద్యోగం లేని వ్యక్తి",
  "AWAITING PAN": "PAN కోసం వేచి ఉంది", "AWAITING AADHAAR": "ఆధార్ కోసం వేచి ఉంది",
  "AWAITING BANK STATEMENT": "బ్యాంక్ స్టేట్‌మెంట్ కోసం వేచి ఉంది", "AWAITING INCOME PROOF": "ఆదాయ రుజువు కోసం వేచి ఉంది",
  "LOAN PURPOSE": "లోన్ ఉద్దేశ్యం", "BORROWER NAME": "రుణగ్రహీత పేరు", "BORROWER TYPE": "రుణగ్రహీత రకం",
  "OCCUPATION DETAILS": "వృత్తి వివరాలు", "LOGIN MOBILE": "లాగిన్ మొబైల్",

  "Loan Journey": "లోన్ జర్నీ", "Loan Products": "లోన్ ఉత్పత్తులు", "Reviewing": "పరిశీలన", "Processing": "ప్రాసెసింగ్", "Preparing": "సిద్ధం చేస్తోంది",
  "Welcome to Professions": "వృత్తులకు స్వాగతం", "One business card gives you up to five relevant matches": "ఒక బిజినెస్ కార్డ్‌తో గరిష్ఠంగా ఐదు సరైన మ్యాచెస్",
  "Resize journey sidebar": "జర్నీ సైడ్‌బార్ వెడల్పు మార్చండి", "Resize borrower sidebar": "లోన్ సైడ్‌బార్ వెడల్పు మార్చండి",
  "Drag to resize. Double-click to reset.": "వెడల్పు మార్చడానికి లాగండి. మళ్లీ సెట్ చేయడానికి రెండుసార్లు క్లిక్ చేయండి.",
  "Start a new chat": "కొత్త చాట్ ప్రారంభించండి", "Page navigation": "పేజీ నావిగేషన్",
  "OXYJOURNEYS home": "OXYJOURNEYS హోమ్", "Explore lenders and investors": "రుణదాతలు మరియు పెట్టుబడిదారులను అన్వేషించండి",
  "Go to OxyJourneys Home Landing Page": "OXYJOURNEYS హోమ్ పేజీకి వెళ్లండి",
  "Start lending or investing (opens in a new tab)": "రుణాలు ఇవ్వడం లేదా పెట్టుబడి ప్రారంభించండి (కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది)",

  "Profession": "వృత్తి", "Classification": "వర్గం", "CEO": "సీఈఓ",
  "Exporter & Hosiery Mfrs.": "ఎగుమతిదారులు మరియు హోసియరీ తయారీదారులు",
  "Meet people who move": "మీ పనిని ముందుకు తీసుకెళ్లే", "your work forward.": "వ్యక్తులను కలవండి.",
  "Upload your card or student ID. We’ll introduce up to 5 relevant people.": "మీ బిజినెస్ కార్డ్ లేదా విద్యార్థి ID అప్‌లోడ్ చేయండి. మీకు సరిపడే గరిష్ఠంగా 5 మందిని పరిచయం చేస్తాం.",
  "Your saved card and the people selected for it.": "మీరు సేవ్ చేసిన కార్డ్ మరియు దానికి ఎంపికైన వ్యక్తులు.",
  "Select": "ఎంచుకోండి", "to chat. Revisit matches in": "చాట్ చేయడానికి. గత మ్యాచెస్‌ను చూడటానికి",
  "In this conversation": "ఈ సంభాషణలో", "Sign in to view the people in this conversation.": "ఈ సంభాషణలో ఉన్న వారిని చూడటానికి లాగిన్ అవ్వండి.",
  "Your journey chat": "మీ జర్నీ చాట్", "Refresh conversation": "సంభాషణను రిఫ్రెష్ చేయండి", "Copy link": "లింక్ కాపీ చేయండి",
  "Try again": "మళ్లీ ప్రయత్నించండి", "Waiting for the chat service": "చాట్ సేవ కోసం వేచి ఉన్నాము",
  "Use Try again to reconnect.": "మళ్లీ కనెక్ట్ కావడానికి తిరిగి ప్రయత్నించండి.",
  "Message your journey partner": "మీ జర్నీ భాగస్వామికి సందేశం పంపండి",
  "Sign in to start your conversation": "మీ సంభాషణను ప్రారంభించడానికి లాగిన్ అవ్వండి",
  "Sign in and connect to start chatting": "చాట్ ప్రారంభించడానికి లాగిన్ అయ్యి కనెక్ట్ అవ్వండి",
  "Write a message…": "సందేశం రాయండి…", "Admin view is read-only": "అడ్మిన్ వీక్షణలో సందేశం పంపలేరు",
  "Enter to send · Shift+Enter for a new line": "పంపడానికి Enter · కొత్త లైన్ కోసం Shift+Enter",
  "Waiting to reconnect": "మళ్లీ కనెక్ట్ కావడానికి వేచి ఉన్నాము", "Connecting…": "కనెక్ట్ అవుతోంది…",
  "Conversation unavailable": "సంభాషణ అందుబాటులో లేదు", "Conversation connected": "సంభాషణ కనెక్ట్ అయింది",
  "Sign in to connect": "కనెక్ట్ కావడానికి లాగిన్ అవ్వండి", "Status unavailable": "స్థితి అందుబాటులో లేదు",
  "You are offline": "మీరు ఆఫ్‌లైన్‌లో ఉన్నారు", "Active now": "ప్రస్తుతం యాక్టివ్‌గా ఉన్నారు", "Inactive": "యాక్టివ్‌గా లేరు",
  "Internal Server Error": "సర్వర్‌లో సమస్య ఏర్పడింది", "Messages": "సందేశాలు", "Session conversation": "సెషన్ సంభాషణ",
  "Journey partner": "జర్నీ భాగస్వామి", "Journey user": "జర్నీ వినియోగదారు", "Participant": "పాల్గొనే వ్యక్తి",
  "This link is incomplete": "ఈ లింక్ అసంపూర్ణంగా ఉంది", "Please open the full conversation link you received on WhatsApp.": "WhatsAppలో మీకు వచ్చిన పూర్తి సంభాషణ లింక్‌ను తెరవండి.",
  "Explore journeys": "జర్నీస్‌ను అన్వేషించండి", "WELCOME TO YOUR JOURNEY": "మీ జర్నీకి స్వాగతం",
  "Let’s connect.": "కనెక్ట్ అవుదాం.", "Sign in with the mobile number linked to this journey to join your shared conversation.": "ఈ జర్నీకి అనుసంధానమైన మొబైల్ నంబర్‌తో లాగిన్ అయ్యి సంభాషణలో చేరండి.",
  "Sign in to join": "చేరడానికి లాగిన్ అవ్వండి", "Continue your journey together.": "మీ జర్నీని కలిసి కొనసాగించండి.",
  "Opening your conversation…": "మీ సంభాషణను తెరుస్తున్నాము…", "Unable to join this conversation": "ఈ సంభాషణలో చేరలేకపోయాం",
  "Your next step starts here": "మీ తదుపరి అడుగు ఇక్కడ మొదలవుతుంది",
  "This conversation is unavailable for your account. Please check the link or sign in with the correct mobile number.": "ఈ సంభాషణ మీ ఖాతాకు అందుబాటులో లేదు. లింక్‌ను తనిఖీ చేయండి లేదా సరైన మొబైల్ నంబర్‌తో లాగిన్ అవ్వండి.",
  "Share your requirements and start the conversation. Everything you send here stays in this shared space.": "మీ అవసరాలను పంచుకుని సంభాషణ ప్రారంభించండి. మీరు పంపే సందేశాలు ఈ సంభాషణలోనే ఉంటాయి.",
  "Hello 👋 Thanks for connecting": "నమస్కారం 👋 కనెక్ట్ అయినందుకు ధన్యవాదాలు",
  "When is a good time to talk?": "మాట్లాడటానికి ఏ సమయం అనుకూలంగా ఉంటుంది?", "Could you share a few more details?": "మరికొన్ని వివరాలు పంచుకోగలరా?",
  "Sending…": "పంపుతోంది…", "Not sent": "పంపబడలేదు", "Sent": "పంపబడింది", "Retry message": "సందేశాన్ని మళ్లీ పంపండి",
  "Conversation link copied": "సంభాషణ లింక్ కాపీ అయింది", "Copy the conversation link from your browser address bar.": "మీ బ్రౌజర్ చిరునామా పట్టీ నుంచి సంభాషణ లింక్‌ను కాపీ చేయండి.",
  "Borrower Verification": "రుణగ్రహీత ధృవీకరణ", "BORROWER PORTAL": "రుణగ్రహీత పోర్టల్",
  "Enter Mobile Number to Continue": "కొనసాగించడానికి మొబైల్ నంబర్ నమోదు చేయండి",
  "Please enter your 10-digit mobile number to start or continue your loan application and access your application history.": "మీ లోన్ దరఖాస్తును ప్రారంభించడానికి లేదా కొనసాగించడానికి, గత దరఖాస్తులను చూడటానికి 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.",
  "Continue with Mobile Number": "మొబైల్ నంబర్‌తో కొనసాగండి", "Verifying Mobile Number…": "మొబైల్ నంబర్‌ను ధృవీకరిస్తున్నాము…",
  "Must be a valid 10-digit Indian number starting with 6, 7, 8, or 9.": "6, 7, 8 లేదా 9తో ప్రారంభమయ్యే చెల్లుబాటు అయ్యే 10 అంకెల భారతీయ మొబైల్ నంబర్ కావాలి.",
  "Your application data and loan history will be securely linked to this account.": "మీ దరఖాస్తు వివరాలు మరియు లోన్ చరిత్ర ఈ ఖాతాతో సురక్షితంగా అనుసంధానమవుతాయి.",
  "e.g. 9849257032": "ఉదా. 9849257032",
  "Please enter your 10-digit mobile number.": "దయచేసి మీ 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.",
  "Mobile number must start with 6, 7, 8, or 9.": "మొబైల్ నంబర్ 6, 7, 8 లేదా 9తో ప్రారంభం కావాలి.",
  "Please enter a valid 10-digit Indian mobile number.": "చెల్లుబాటు అయ్యే 10 అంకెల భారతీయ మొబైల్ నంబర్ నమోదు చేయండి.",
  "Loan assistance": "లోన్ సహాయం", "New Application": "కొత్త దరఖాస్తు", "LOAN PRODUCTS": "లోన్ ఉత్పత్తులు", "Core Offers": "ప్రధాన ఆఫర్లు",
  "Study Abroad Loans": "విదేశీ విద్య లోన్స్", "Higher education & global admissions": "ఉన్నత విద్య మరియు విదేశీ ప్రవేశాలు", "Up to ₹1 Cr": "గరిష్ఠంగా ₹1 కోటి",
  "Unstoppable Loans": "అన్‌స్టాపబుల్ లోన్స్", "Instant personal loan for salaried": "ఉద్యోగులకు త్వరిత వ్యక్తిగత లోన్", "Fast Track": "త్వరిత ప్రక్రియ",
  "Gold Loans": "గోల్డ్ లోన్స్", "Instant liquidity against gold jewelry": "బంగారు ఆభరణాలపై తక్షణ లోన్", "Low Interest": "తక్కువ వడ్డీ",
  "Builder Loans": "బిల్డర్ లోన్స్", "Real estate & construction funding": "రియల్ ఎస్టేట్ మరియు నిర్మాణానికి నిధులు", "Up to ₹5 Cr": "గరిష్ఠంగా ₹5 కోట్లు",
  "Bridge / Farmer Loans": "బ్రిడ్జ్ / రైతు లోన్స్", "Agriculture & bridge working capital": "వ్యవసాయం మరియు నిర్వహణ మూలధనం", "Flexible Terms": "సౌకర్యవంతమైన నిబంధనలు",
  "Content Creator Loans": "కంటెంట్ క్రియేటర్ లోన్స్", "Equipment, studio & creator finance": "పరికరాలు, స్టూడియో మరియు సృష్టికర్తలకు నిధులు", "Creators": "సృష్టికర్తలు",
  "Lending Architecture": "రుణ వ్యవస్థ", "(P2P NBFC)": "(P2P NBFC)", "(Banks / NBFCs)": "(బ్యాంకులు / NBFCలు)",
  "Loan Amount": "లోన్ మొత్తం", "Search loan products...": "లోన్ ఉత్పత్తులను వెతకండి…",
  "e.g., I want 5 lakhs loan for study abroad": "ఉదా. విదేశీ విద్య కోసం నాకు 5 లక్షల లోన్ కావాలి",
  "e.g., Study abroad, Unsecured salary loan, Business...": "ఉదా. విదేశీ విద్య, ఉద్యోగి లోన్, వ్యాపారం…",
  "Enter 10-digit mobile number (e.g., 9849257032)": "10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి (ఉదా. 9849257032)",
  "Enter full name exactly as on PAN card": "PAN కార్డ్‌పై ఉన్నట్లే పూర్తి పేరు నమోదు చేయండి",
  "e.g., Salaried, Student, Business owner...": "ఉదా. ఉద్యోగి, విద్యార్థి, వ్యాపార యజమాని…",
  "Type your response about your work and income...": "మీ పని మరియు ఆదాయం గురించి సమాధానం రాయండి…",
  "Upload or attach PAN card photo/PDF...": "PAN కార్డ్ ఫోటో/PDF జోడించండి…",
  "Upload or attach Aadhaar card photo/PDF...": "ఆధార్ కార్డ్ ఫోటో/PDF జోడించండి…",
  "Upload latest payslip (optional) or type here...": "ఇటీవలి జీతపు స్లిప్ జోడించండి (ఐచ్ఛికం) లేదా ఇక్కడ రాయండి…",
  "Upload last 3-6 months bank statement PDF...": "గత 3–6 నెలల బ్యాంక్ స్టేట్‌మెంట్ PDF జోడించండి…",
  "Type your confirmation or questions...": "మీ అంగీకారం లేదా ప్రశ్నలను ఇక్కడ రాయండి…",
  "Application submitted successfully": "దరఖాస్తు విజయవంతంగా సమర్పించబడింది",
  "Responses may contain mistakes. Please verify important financial information.": "సమాధానాల్లో పొరపాట్లు ఉండవచ్చు. ముఖ్యమైన ఆర్థిక సమాచారాన్ని ధృవీకరించండి.",
  "Attach a document": "పత్రం జోడించండి", "Voice input": "వాయిస్ ఇన్‌పుట్", "Stop listening": "వినడం ఆపండి",
  "Reviewing your request": "మీ అభ్యర్థనను పరిశీలిస్తున్నాము", "Understanding the details you shared": "మీరు పంచుకున్న వివరాలను అర్థం చేసుకుంటున్నాము",
  "Processing your request": "మీ అభ్యర్థనను ప్రాసెస్ చేస్తున్నాము", "Finding the most relevant next step": "సరైన తదుపరి దశను కనుగొంటున్నాము",
  "Preparing your response": "మీ సమాధానాన్ని సిద్ధం చేస్తున్నాము", "Getting everything ready for you": "మీ కోసం అన్నీ సిద్ధం చేస్తున్నాము",
  "Checking your documents and continuing the journey": "మీ పత్రాలను తనిఖీ చేసి జర్నీని కొనసాగిస్తున్నాము",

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
  "I want to grow my proprietorship and need GST and licence support": "నా వ్యాపారాన్ని పెంచడానికి GST మరియు లైసెన్స్ సహాయం కావాలి",
  "I need help scaling my business and finding funding": "నా వ్యాపారాన్ని విస్తరించడానికి, నిధులు పొందడానికి సహాయం కావాలి",
  "I need guidance on director duties and company compliance": "డైరెక్టర్ బాధ్యతలు మరియు కంపెనీ నియమాలపై మార్గదర్శకం కావాలి",
  "I need a specialist doctor for a second opinion": "రెండవ అభిప్రాయం కోసం నిపుణ వైద్యుడు కావాలి",
  "I need an advocate for a property dispute": "ఆస్తి వివాదం కోసం న్యాయవాది కావాలి",
  "I need advice on company strategy and board governance": "కంపెనీ వ్యూహం మరియు బోర్డు నిర్వహణపై సలహా కావాలి",
  "I need an engineer for a technical consultation on my project": "నా ప్రాజెక్టుకు సాంకేతిక సలహా ఇవ్వగల ఇంజనీర్ కావాలి",
  "I am looking for the right school or course for my child": "నా బిడ్డకు సరైన పాఠశాల లేదా కోర్సు కావాలి",
  "I need a CA to file my income tax returns": "ఆదాయపు పన్ను రిటర్న్ దాఖలు చేయడానికి చార్టర్డ్ అకౌంటెంట్ కావాలి",
  "I need help managing and growing my business as an owner": "యజమానిగా నా వ్యాపార నిర్వహణ, అభివృద్ధికి సహాయం కావాలి",
  "I want to buy a property and need a trusted real estate advisor": "ఆస్తి కొనడానికి విశ్వసనీయ రియల్ ఎస్టేట్ సలహాదారు కావాలి",
  "I need a mentor for leadership and scaling my company": "నా కంపెనీ నాయకత్వం, విస్తరణకు మెంటర్ కావాలి",
  "I want to start a home-based business and need guidance": "ఇంటి నుంచి వ్యాపారం ప్రారంభించడానికి మార్గదర్శకం కావాలి",
  "I need help drafting a partnership deed for my firm": "నా సంస్థకు భాగస్వామ్య ఒప్పందం రూపొందించడంలో సహాయం కావాలి",
  "I need a civil engineer for a building design and structural check": "భవనం రూపకల్పన, నిర్మాణ తనిఖీకి సివిల్ ఇంజనీర్ కావాలి",
  "I am looking for a builder to construct my house": "నా ఇల్లు నిర్మించడానికి బిల్డర్ కోసం చూస్తున్నాను",
  "I need advice on business loans and bank accounts": "వ్యాపార లోన్స్ మరియు బ్యాంకు ఖాతాలపై సలహా కావాలి",
  "I want to export hosiery products and need help with export licences": "హోసియరీ ఉత్పత్తుల ఎగుమతికి లైసెన్స్ సహాయం కావాలి",
  "I need help with business registration and compliance": "వ్యాపార నమోదు మరియు నియమాల పాటింపులో సహాయం కావాలి",
  "I need guidance on running an association or club effectively": "సంఘం లేదా క్లబ్‌ను సమర్థంగా నిర్వహించడానికి మార్గదర్శకం కావాలి",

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
  const roleMatch = message.match(/^I'm looking for (?:a|an|someone in) (.+)$/i);
  if (roleMatch) {
    const role = translateUiText(roleMatch[1]);
    if (role !== roleMatch[1]) return role + " కోసం చూస్తున్నాను";
  }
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

const exactCaseInsensitive = new Map(Object.entries(exact).map(([source, target]) => [source.toLocaleLowerCase("en"), target]));

export function translateUiText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return value;
  let translated = exact[trimmed] || exactCaseInsensitive.get(trimmed.toLocaleLowerCase("en"));
  if (!translated) {
    const patterns: Array<[RegExp, (...matches: string[]) => string]> = [
      [/^(\d+) messages$/, (_all, count) => `${count} సందేశాలు`],
      [/^More journeys \((\d+)\)$/, (_all, count) => `మరిన్ని జర్నీస్ (${count})`],
      [/^Users \((\d+)\)$/, (_all, count) => `వినియోగదారులు (${count})`],
      [/^Reply to (.+?)(?:\.\.\.|…)$/, (_all, name) => `${name}కు సమాధానం రాయండి…`],
      [/^Chat with (.+)$/, (_all, name) => `${name}తో చాట్`],
      [/^Started (.+)$/, (_all, date) => `${date}న ప్రారంభమైంది`],
      [/^Signed in as (.+)$/, (_all, name) => `${name}గా లాగిన్ అయ్యారు`],
      [/^Get OTP via (.+)$/, (_all, method) => `${method} ద్వారా OTP పొందండి`],
      [/^Resend OTP in (\d+)s$/, (_all, seconds) => `${seconds} సెకన్లలో OTP మళ్లీ పంపండి`],
      [/^Enter (\d+)-digit OTP$/, (_all, count) => `${count} అంకెల OTP నమోదు చేయండి`],
      [/^Remove (.+)$/, (_all, name) => `${name} తొలగించండి`],
      [/^Open chat with (.+)$/, (_all, name) => `${name}తో చాట్ తెరవండి`],
      [/^Already connected with (.+)$/, (_all, name) => `${name}తో ఇప్పటికే కనెక్ట్ అయ్యారు`],
      [/^Connect with (.+)$/, (_all, name) => `${name}తో కనెక్ట్ అవ్వండి`],
      [/^Ask about (.+?)(?:\.\.\.|…)$/, (_all, topic) => { const translatedTopic = translateUiText(topic); return translatedTopic === topic ? "ఈ జర్నీ గురించి అడగండి…" : `${translatedTopic} గురించి అడగండి…`; }],
      [/^Welcome to (.+)$/, (_all, title) => `${translateUiText(title)} విభాగానికి స్వాగతం`],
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
    try {
      const saved = window.localStorage.getItem(LANGUAGE_KEY);
      if (saved === "en" || saved === "te") return saved;
    } catch { /* use browser language */ }
    return navigator.language?.toLowerCase().startsWith("te") ? "te" : "en";
  });
  const setLanguage = (next: AppLanguage) => {
    try { window.localStorage.setItem(LANGUAGE_KEY, next); } catch { /* unavailable */ }
    setLanguageState(next);
  };
  useEffect(() => {
    document.documentElement.lang = language;
    document.body.dataset.language = language;
    try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* unavailable */ }
  }, [language]);
  const value = useMemo(() => ({ language, isTelugu: language === "te", setLanguage, t: (en: string, te: string) => language === "te" ? te : en }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() { const state = useContext(LanguageContext); if (!state) throw new Error("LanguageProvider is required"); return state; }

export function LanguageToggle({ showEnglish = false }: { showEnglish?: boolean } = {}) {
  const { language, setLanguage } = useLanguage();
  if (language === "te" && !showEnglish) return null;
  return <button type="button" className="app-language-button" onClick={() => setLanguage(language === "en" ? "te" : "en")} aria-label={language === "en" ? "తెలుగులోకి మార్చండి" : "Switch to English"}>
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
    const observer = new MutationObserver(records => records.forEach(record => {
      if (record.type === "characterData" || record.type === "attributes") visit(record.target);
      else record.addedNodes.forEach(visit);
    }));
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
    return () => observer.disconnect();
  }, [language]);
  return null;
}
