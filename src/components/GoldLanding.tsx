import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, UserRound, Network, X, Upload, BookOpen, Stethoscope, UsersRound, Landmark, ShoppingBag, CreditCard, PenLine, ImagePlus, BookHeart } from "lucide-react";
import { LOGO } from "../data/journeyData";
import { getJourneyIdentity } from "../services/vibeCodeApi";
import type { ChatStart } from "./HomeLanding";
import StoryShowcase from "./StoryShowcase";
import "./GoldLanding.css";
import GoldHeader from "./GoldHeader";

const OXYGOLD_URL = "https://www.oxygold.ai/register/?utm_source=oxyjourneys";

const JourneyLoginModal = lazy(() => import("./JourneyLoginModal"));
// Organic photo frame from the design, in 0–1 units so it stretches with its box.
const PHOTO_SHAPE = "M.36 0H.68C.88 0 1 .14 1 .36V.68C1 .87 .9 1 .74 1H.1C.04 1 .02 .96 .03 .9C.045 .8 .05 .7 .05 .6C.05 .26 .17 0 .36 0Z";

// Questions that help a visitor remember a story worth telling.
const MEMORY_PROMPTS = [
  { question: "Which piece of gold would you never part with?", title: "The gold I would never part with" },
  { question: "Did gold ever help your family through a hard time?", title: "When gold helped my family" },
  { question: "Who gave you your very first gold gift?", title: "My first gold gift" },
  { question: "Did gold ever help you chase a dream?", title: "The gold behind my dream" },
];

type Story = { id: string; name: string; title: string; body: string; media?: string; video?: boolean };
type Props = { onHome: () => void; onStart: (start?: ChatStart) => void; onBusinessCard: () => void };

export default function GoldLanding({ onHome, onStart, onBusinessCard }: Props) {
  const [view, setView] = useState(() => new URLSearchParams(location.search).get("view") === "stories" ? "stories" : "landing");
  const [loginOpen, setLoginOpen] = useState(false);
  const pendingStory = useRef(false);
  const [signedIn, setSignedIn] = useState(() => Boolean(getJourneyIdentity()));
  const [uploadOpen, setUploadOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [stories, setStories] = useState<Story[]>([]);
  const [error, setError] = useState("");
  const [promptIndex, setPromptIndex] = useState(0);
  const [promptPaused, setPromptPaused] = useState(false);
  const prompt = MEMORY_PROMPTS[promptIndex];
  const mediaUrls = useRef<string[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => () => mediaUrls.current.forEach(url => URL.revokeObjectURL(url)), []);
  useEffect(() => { if (uploadOpen) dialogRef.current?.showModal(); }, [uploadOpen]);

  useEffect(() => {
    if (view !== "landing" || uploadOpen || promptPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setPromptIndex(index => (index + 1) % MEMORY_PROMPTS.length), 5000);
    return () => window.clearInterval(timer);
  }, [view, uploadOpen, promptPaused]);

  function openStory(title = "", body = "") {
    if (!getJourneyIdentity()) { pendingStory.current = true; setLoginOpen(true); return; }
    window.location.assign("/post?new=1");
  }

  function publishStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const title = String(data.get("title") || "").trim();
    const body = String(data.get("body") || "").trim();
    const file = data.get("media") as File;
    if (!name || !title || !body) { setError("Please add your name, a title, and your story."); return; }
    if (file?.size && (!/^(image\/(jpeg|png|webp)|video\/mp4)$/.test(file.type) || file.size > 25 * 1024 * 1024)) {
      setError("Choose a JPG, PNG, WebP, or MP4 file under 25 MB."); return;
    }
    const media = file?.size ? URL.createObjectURL(file) : undefined;
    if (media) mediaUrls.current.push(media);
    setStories(previous => [{ id: crypto.randomUUID(), name, title, body, media, video: file?.type === "video/mp4" }, ...previous]);
    setUploadOpen(false); setView("stories"); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <div className={`gold-page${view === "landing" ? " is-landing" : ""}`}>
    <GoldHeader view={view} signedIn={signedIn} onHome={() => { setView("landing"); onHome(); }} onStories={() => setView("stories")} onJourneys={() => onStart()} onLogin={() => setLoginOpen(true)} />

    <main>
      {view === "landing" && <section className="gold-hero">
        <div className="gold-hero-copy">
          <div className="gold-sponsor">
            <span>Sponsored by</span>
            <a href={OXYGOLD_URL}><img src="/oxygold-logo.webp" alt="OXYGOLD.AI — every journey, wealth secured." width={460} height={140} /></a>
          </div>
          <div className="gold-poster">
            <a className="gold-poster-link" href={OXYGOLD_URL} target="_blank" rel="noopener noreferrer">
              <img src="/oxygold-silver-offer.jpg" alt="Buy 5 grams of silver, win 5 grams of silver. One lucky winner every day receives a free 5-gram silver coin." width={1600} height={800} />
            </a>
          </div>
          <h1><span>Share Your </span><span><em>Gold Story</em></span></h1>
          <svg className="gold-underline" viewBox="0 0 400 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13C110 4 270 2 397 9" pathLength="1" /></svg>
          <p className="gold-lead">How Gold Helped You In Life?</p>
          <div className="gold-actions">
            <button className="gold-primary" onClick={() => openStory()}>Share My Story <span><ArrowRight size={22} /></span></button>
            <button className="gold-secondary" onClick={() => { setView("stories"); window.scrollTo({ top: 0 }); }}><BookOpen size={18} aria-hidden="true" />Read Stories</button>
          </div>
          <ol className="gold-steps" aria-label="How to share your story">
            <li><i><PenLine size={17} aria-hidden="true" /></i>Write your memory</li>
            <li><i><ImagePlus size={17} aria-hidden="true" /></i>Add photo</li>
            <li><i><BookHeart size={17} aria-hidden="true" /></i>See it in posts</li>
          </ol>
        </div>
        <div className="gold-art">
          <svg className="gold-ribbons" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <clipPath id="gold-photo-shape" clipPathUnits="objectBoundingBox"><path d={PHOTO_SHAPE} /></clipPath>
              <linearGradient id="gold-ribbon-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fbe7b5" /><stop offset=".5" stopColor="#eac46f" /><stop offset="1" stopColor="#fbeac0" />
              </linearGradient>
            </defs>
            <path className="gold-ribbon is-outer" d={PHOTO_SHAPE} fill="url(#gold-ribbon-fill)" />
            <path className="gold-ribbon is-inner" d={PHOTO_SHAPE} fill="url(#gold-ribbon-fill)" />
          </svg>
          <div className="gold-sparkles" aria-hidden="true">{[1, 2, 3, 4, 5, 6].map(n => <i key={n}>✦</i>)}</div>
          <div className="gold-photo"><img src="/gold-mother-daughter.png" alt="A mother gently putting gold bangles on her daughter" /></div>
          <svg className="gold-ribbons" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path className="gold-photo-edge" d={PHOTO_SHAPE} /></svg>
          <button type="button" className="gold-memory" onClick={() => openStory(prompt.title)} onMouseEnter={() => setPromptPaused(true)} onMouseLeave={() => setPromptPaused(false)} onFocus={() => setPromptPaused(true)} onBlur={() => setPromptPaused(false)}>
            <strong key={promptIndex}>{prompt.question}</strong>
            <span className="gold-memory-link">Tell this story <ArrowRight size={15} aria-hidden="true" /></span>
          </button>
        </div>
      </section>}

      {view === "stories" && <section className="gold-content">
        {stories.length > 0 && <div className="gold-mine">
          <div className="gold-section-heading"><h2>Your stories from this visit</h2><p className="gold-preview-note">Not published or saved to an account yet.</p></div>
          <div className="gold-stories">{stories.map(story => <article key={story.id} className="gold-story">{story.media && (story.video ? <video controls preload="metadata" src={story.media} aria-label={story.title} /> : <img src={story.media} alt={story.title} />)}<div><span className="gold-story-author">By {story.name}</span><h2>{story.title}</h2><p>{story.body}</p></div></article>)}</div>
        </div>}
        <StoryShowcase onWrite={openStory} />
      </section>}
    </main>

    <section className="gold-match" aria-label="Our Matchmaking Engine"><div className="gold-match-title"><Network size={31} /><strong>Our Matchmaking Engine</strong></div><div className="gold-match-links"><button onClick={() => onStart({ view: "profession", classification: "Doctor" })}><Stethoscope size={17} aria-hidden="true" />Doctor – Patient</button><button onClick={() => onStart({ prompt: "Help me connect with the right employee or employer" })}><UsersRound size={17} aria-hidden="true" />Employee – Employer</button><button onClick={() => onStart({ prompt: "Help me connect with the right lender or borrower" })}><Landmark size={17} aria-hidden="true" />Lender – Borrower</button><button onClick={() => onStart({ prompt: "Help me connect with the right buyer or seller" })}><ShoppingBag size={17} aria-hidden="true" />Buyer – Seller</button><button onClick={onBusinessCard}><CreditCard size={17} aria-hidden="true" />Business Card – Lead <ArrowRight size={16} /></button></div></section>

    {uploadOpen && <dialog ref={dialogRef} aria-labelledby="gold-upload-title" className="gold-upload" onCancel={() => setUploadOpen(false)} onClick={event => { if (event.target === event.currentTarget) setUploadOpen(false); }}><form onSubmit={publishStory}><button className="gold-close" type="button" aria-label="Close story form" onClick={() => setUploadOpen(false)}><X /></button><span className="gold-eyebrow">YOUR GOLD. YOUR JOURNEY.</span><h2 id="gold-upload-title">Share your gold story</h2><p className="gold-preview-note">This is a frontend preview. Your story stays in this visit only.</p><label>Your name<input name="name" autoComplete="name" defaultValue={localStorage.getItem("userName") || ""} required maxLength={80} /></label><label>Story title<input name="title" defaultValue={draftTitle} required maxLength={120} placeholder="The gold that helped me start again" /></label><label>Your story<textarea name="body" defaultValue={draftBody} rows={6} required maxLength={5000} placeholder="Tell us how gold made a difference in your life…" /></label><label className="gold-file"><span><Upload size={18} /> Add a photo or video (optional)</span><input name="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" /><small>JPG, PNG, WebP or MP4 · up to 25 MB</small></label>{error && <p role="alert" className="gold-error">{error}</p>}<button type="submit" className="gold-primary">Add to Stories <ArrowRight size={20} /></button></form></dialog>}
    {loginOpen && <Suspense fallback={<p role="status">Loading sign in…</p>}><JourneyLoginModal open sessionId="" onClose={() => { pendingStory.current = false; setLoginOpen(false); }} onSuccess={() => { setSignedIn(Boolean(getJourneyIdentity())); setLoginOpen(false); if (pendingStory.current && getJourneyIdentity()) { pendingStory.current = false; window.location.assign("/post?new=1"); } }} /></Suspense>}
  </div>;
}