import { useEffect, useRef, useState } from "react";
import { UserRound } from "lucide-react";
import { LOGO } from "../data/journeyData";
import { LanguageToggle, TELUGU_LOGO, useLanguage } from "../i18n/LanguageContext";
import "./GoldLanding.css";
type Props = { view: string; signedIn: boolean; onHome: () => void; onStories: () => void; onJourneys: () => void; onLogin: () => void };

/* ---------- Tune the animation here ---------- */
const HAT_LEFT = 0.90;        // cap centre as a fraction of the logo width (over the "Y/S" edge)
const HAT_SIZE = 0.175;       // cap width as a fraction of the logo width
const HAT_SINK = 4;           // px the fur brim overlaps the letters below it
const HAT_DROP_IN = 1.1;      // s: hat lands on the logo
const SNOW_UNTIL = 9.5;       // s: new flakes stop
const SAG_AT = 8;             // s: the cap starts to tilt under the snow
const FALL_AT = 10.5;         // s: the cap tips off
const SNOW_SLIDES_AT = 10.9;  // s: the snow on the letters follows it
const CYCLE = 13.5;           // s: start again
const FLAKES_PER_SECOND = 45;
const MAX_PILE = 4;            // px: deepest snow on any column

/* Canvas is larger than the logo so snow has room to arrive and drop. Keep in sync with .gold-logo-snow in GoldLanding.css. */
const PAD_TOP = 36, PAD_X = 16, PAD_BOTTOM = 56;
const BIN = 2;                // px width of one snow column

type Flake = { x: number; y: number; r: number; vy: number; phase: number };
type Clump = { x: number; y: number; r: number; vx: number; vy: number; delay: number };

/** First opaque pixel of each column of the logo, so snow sits on the letters and not on a box. */
function readSurface(img: HTMLImageElement, w: number, h: number): number[] {
  const bins = Math.ceil(w / BIN);
  const flat = () => Array<number>(bins).fill(2);
  const probe = document.createElement("canvas");
  probe.width = w;
  probe.height = h;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return flat();
  try {
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    return Array.from({ length: bins }, (_, bin) => {
      const x = Math.min(w - 1, bin * BIN);
      for (let y = 0; y < h; y++) if (data[(y * w + x) * 4 + 3] > 90) return y;
      return Infinity; // empty column: flakes pass through
    });
  } catch {
    return flat(); // image from another origin without CORS: pixels cannot be read
  }
}

function SeasonalLogo({ src, alt, isTelugu }: { src: string; alt: string; isTelugu: boolean }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hatRef = useRef<HTMLSpanElement>(null);
  const hatSnowRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const img = imgRef.current, canvas = canvasRef.current, hat = hatRef.current;
    const hatSnow = hatSnowRef.current;
    const ctx = canvas?.getContext("2d");
    if (!img || !canvas || !hat || !hatSnow || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, frame = 0, last = 0, time = 0, spawn = 0;
    let surface: number[] = [], pile: number[] = [];
    let flakes: Flake[] = [], clumps: Clump[] = [];
    let fallen = false;

    function seatHat() {
      const hatLeft = isTelugu ? 0.88 : 0.90;
      // Size is set here so the cap stays correct on desktop and mobile
      hat!.style.width = `${w * HAT_SIZE}px`;
      hat!.style.height = `${w * HAT_SIZE * 66 / 80}px`; // 80 x 66 is the SVG viewBox
      // Highest letter pixel under the middle of the brim
      const from = Math.floor((hatLeft * w - 7) / BIN), to = Math.ceil((hatLeft * w + 7) / BIN);
      const top = Math.min(...surface.slice(Math.max(0, from), to));
      const y = Number.isFinite(top) ? top : 2;
      hat!.style.left = `${hatLeft * 100}%`;
      // Never let the hat go above the header, or the top of the page cuts it off
      const header = img!.closest("header");
      const room = header ? img!.getBoundingClientRect().top - header.getBoundingClientRect().top : Infinity;
      hat!.style.top = `${Math.max(2 - room, y + HAT_SINK - hat!.offsetHeight)}px`;
    }

    function reset() {
      time = 0;
      spawn = 0;
      fallen = false;
      flakes = [];
      clumps = [];
      pile = surface.map(() => 0);
    }

    function measure() {
      w = img!.offsetWidth;
      h = img!.offsetHeight;
      if (!w || !h || !img!.complete) return;
      const dpr = window.devicePixelRatio || 1;
      canvas!.width = (w + PAD_X * 2) * dpr;
      canvas!.height = (h + PAD_TOP + PAD_BOTTOM) * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, PAD_X * dpr, PAD_TOP * dpr); // (0,0) = logo top left
      surface = readSurface(img!, w, h);
      reset();
      seatHat();
    }

    function land(bin: number, amount: number) {
      // Spread onto close neighbours at a similar height for a soft, rounded drift
      for (let offset = -2; offset <= 2; offset++) {
        const i = bin + offset;
        if (Math.abs(surface[i] - surface[bin]) <= 4) {
          const cap = MAX_PILE * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.23))); // uneven, so it looks drifted
          pile[i] = Math.min(cap, pile[i] + amount / (1 + Math.abs(offset)));
        }
      }
    }

    function breakOff() {
      fallen = true;
      pile.forEach((depth, i) => {
        if (depth < 0.8 || i % 2) return;
        clumps.push({
          x: i * BIN, y: surface[i] - depth / 2, r: 1 + depth / 2.4,
          vx: (Math.random() - 0.5) * 24, vy: Math.random() * 15, delay: Math.random() * 0.5,
        });
      });
      pile.fill(0);
    }

    function dot(x: number, y: number, r: number, color: string) {
      ctx!.fillStyle = color;
      ctx!.beginPath();
      ctx!.arc(x, y, r, 0, Math.PI * 2);
      ctx!.fill();
    }

    function moveHat() {
      // Snow collecting on the cap itself (0 = none, 1 = full)
      const load = Math.min(1, Math.max(0, (time - 2) / (SAG_AT - 1)));
      // How far the weight has pushed the cap over (0 = upright, 1 = about to tip)
      const sag = Math.min(1, Math.max(0, (time - SAG_AT) / (FALL_AT - SAG_AT)));

      let x = 0, y = 2 * sag, opacity = 1;
      let rotate = 8 + 24 * sag * sag + Math.sin(time * 14) * 3 * sag; // right tilt, then wobble as snow weighs it down
      let turn = Math.sin(time * 1.4) * 18 * (1 - sag);
      if (time < HAT_DROP_IN) {
        const p = time / HAT_DROP_IN;
        const ease = 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2; // small overshoot
        y = -34 * (1 - ease);
        opacity = Math.min(1, p * 3);
      } else if (time > FALL_AT) {
        const t = time - FALL_AT;
        x = 22 * t;
        y += 80 * t * t;
        rotate += 110 * t * t + 40 * t;
        opacity = Math.max(0, 1 - Math.max(0, t - 0.6) / 0.6);
      }
      hatSnow!.style.transform = `scale(${load})`;
      hat!.style.opacity = String(opacity);
      hat!.style.transform =
        `translate(calc(-50% + ${x}px), ${y}px) perspective(220px) rotateY(${turn}deg) rotateZ(${rotate}deg)`;
    }

    function draw(dt: number) {
      ctx!.clearRect(-PAD_X, -PAD_TOP, w + PAD_X * 2, h + PAD_TOP + PAD_BOTTOM);

      if (time < SNOW_UNTIL) {
        spawn += dt * FLAKES_PER_SECOND;
        while (spawn >= 1) {
          spawn -= 1;
          flakes.push({
            x: Math.random() * (w + PAD_X) - PAD_X / 2, y: -PAD_TOP,
            r: 0.9 + Math.random() * 1.6, vy: 22 + Math.random() * 24, phase: Math.random() * 6.3,
          });
        }
      }
      if (!fallen && time >= SNOW_SLIDES_AT) breakOff();

      flakes = flakes.filter(flake => {
        flake.y += flake.vy * dt;
        flake.x += Math.sin(time * 2 + flake.phase) * 9 * dt;
        const bin = Math.round(flake.x / BIN);
        const ground = surface[bin];
        if (!fallen && ground !== undefined && flake.y >= ground - pile[bin]) {
          land(bin, flake.r * 0.8);
          return false;
        }
        return flake.y < h + PAD_BOTTOM;
      });

      // Pile: a blue-grey shadow pass first, so white snow stays visible on the cream header
      for (const [color, shift] of [["rgba(108,132,168,.55)", 0.9], ["#fff", 0]] as const) {
        pile.forEach((depth, i) => {
          if (depth > 0.3) dot(i * BIN, surface[i] - depth * 0.45 + shift, 0.7 + depth * 0.5, color);
        });
      }

      for (const flake of flakes) {
        dot(flake.x, flake.y + 0.6, flake.r + 0.5, "rgba(108,132,168,.5)");
        dot(flake.x, flake.y, flake.r, "#fff");
      }

      clumps = clumps.filter(clump => {
        if (clump.delay > 0) clump.delay -= dt;
        else {
          clump.vy += 160 * dt;
          clump.x += clump.vx * dt;
          clump.y += clump.vy * dt;
        }
        ctx!.globalAlpha = Math.max(0, Math.min(1, (h + PAD_BOTTOM - clump.y) / 40));
        dot(clump.x, clump.y + 0.9, clump.r, "rgba(108,132,168,.55)");
        dot(clump.x, clump.y, clump.r, "#fff");
        ctx!.globalAlpha = 1;
        return clump.y < h + PAD_BOTTOM;
      });
    }

    function tick(now: number) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; // cap after a background tab
      last = now;
      time += dt;
      if (time >= CYCLE) reset();
      if (surface.length) {
        draw(dt);
        moveHat();
      }
      frame = requestAnimationFrame(tick);
    }

    function start() {
      cancelAnimationFrame(frame);
      last = 0;
      measure();
      if (reduced.matches) { // still hat, no snow
        ctx!.clearRect(-PAD_X, -PAD_TOP, w + PAD_X * 2, h + PAD_TOP + PAD_BOTTOM);
        hatSnow!.style.transform = "scale(0)";
        hat!.style.opacity = "1";
        hat!.style.transform = "translate(-50%, 0) rotateZ(-8deg)";
      } else {
        frame = requestAnimationFrame(tick);
      }
    }

    const resize = new ResizeObserver(() => {
      if (img.offsetWidth !== w || img.offsetHeight !== h) start();
    });
    resize.observe(img);
    img.addEventListener("load", start);
    reduced.addEventListener("change", start);
    start();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      img.removeEventListener("load", start);
      reduced.removeEventListener("change", start);
    };
  }, [src, isTelugu]);

  return (
    <span className="gold-logo-seasonal">
      <img ref={imgRef} src={isTelugu ? TELUGU_LOGO : src} alt={alt} data-no-auto-translate="true" />
      <canvas ref={canvasRef} className="gold-logo-snow" aria-hidden="true" />
      <span ref={hatRef} className="gold-christmas-hat" aria-hidden="true">
        <svg viewBox="0 0 80 66">
          <defs>
            <radialGradient id="hat-cloth" cx="36%" cy="30%" r="80%">
              <stop offset="0" stopColor="#ff6b5e" />
              <stop offset=".45" stopColor="#d91f2a" />
              <stop offset="1" stopColor="#6e0712" />
            </radialGradient>
            <radialGradient id="hat-fur" cx="38%" cy="28%" r="78%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset=".65" stopColor="#eef2f8" />
              <stop offset="1" stopColor="#a9b6cc" />
            </radialGradient>
          </defs>
          {/* cone with the tip folded to the right */}
          <path d="M13 52C15 30 27 9 43 7c13-1.5 23 9 27 26-7-9-13-11-17-9 4 8 9 17 11 28Z" fill="url(#hat-cloth)" />
          {/* crease under the fold */}
          <path d="M53 24c-6-5-13-5-19 1 8-2 14 1 21 9Z" fill="#7d0a15" opacity=".55" />
          <path d="M20 45C23 29 31 17 42 13" fill="none" stroke="#ff9d90" strokeWidth="3" strokeLinecap="round" opacity=".55" />
          {/* fur brim */}
          <ellipse cx="39" cy="55" rx="31" ry="7.5" fill="#b4c0d4" />
          {[11, 19, 28, 38, 48, 57, 66].map((cx, i) => (
            <circle key={cx} cx={cx} cy={i === 0 || i === 6 ? 53 : 54.5} r="7.4" fill="url(#hat-fur)" />
          ))}
          {/* pompom */}
          <circle cx="69" cy="36" r="9" fill="url(#hat-fur)" />
          {/* snow that builds up on the cap */}
          <g ref={hatSnowRef} style={{ transformOrigin: "42px 11px", transform: "scale(0)" }}>
            <path d="M23 20c-3-7 4-10 8-9 1-8 12-11 17-6 7-2 14 3 12 9 6 3 3 11-3 9-3 4-9 2-10-2-4 4-10 3-12-1-4 4-11 5-12 0Z"
              fill="#fff" stroke="#a9b6cc" strokeWidth="2" />
          </g>
        </svg>
      </span>
    </span>
  );
}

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
      <a className="gold-brand" href="/" aria-label={t("OXYJOURNEYS landing page", "OXYJOURNEYS హోమ్ పేజీ")} onClick={event => { event.preventDefault(); onHome(); window.scrollTo({ top: 0, behavior: "smooth" }); }}><SeasonalLogo src={LOGO} alt="OXYJOURNEYS" isTelugu={isTelugu} />{!isTelugu && <span className="gold-brand-tagline">Every journey, one AI partner</span>}</a>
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
