import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import "./StoryShowcase.css";

type Props = { onWrite: (title?: string, body?: string) => void };

const EXAMPLES = [
  { image: "home-help", tag: "Gold at home", first: "Gold At Home.", second: "Help In One Day." },
  { image: "father", tag: "Treatment", first: "Mother’s Gold.", second: "Father’s Treatment." },
  { image: "new-home", tag: "New home", first: "Wife’s Gold.", second: "Family’s New Home." },
  { image: "honour", tag: "Honour", first: "Family Gold.", second: "Family Honour Saved." },
  { image: "business", tag: "Business", first: "Business Profit.", second: "Gold Savings." },
  { image: "education", tag: "Education", first: "Grandmother’s Bangles.", second: "Grandson’s Education." },
  { image: "wedding", tag: "Wedding", first: "Mother’s Gold.", second: "Daughter’s Wedding." },
  { image: "monthly-gram", tag: "Monthly saving", first: "Every Month 1 Gram.", second: "Daughter’s Future Safe." },
  { image: "first-salary", tag: "First salary", first: "First Salary.", second: "First Gold Coin." },
];

export default function StoryShowcase({ onWrite }: Props) {
  const [active, setActive] = useState(0);
  const total = EXAMPLES.length;
  const [line, setLine] = useState("");
  const current = EXAMPLES[active];

  useEffect(() => {
    const timer = window.setTimeout(() => setActive(index => (index + 1) % total), 5000);
    return () => window.clearTimeout(timer);
  }, [active, total]);

  return <div className="story-show">
    <div className="story-hero">
      {EXAMPLES.map(({ image }, index) => <div key={image} aria-hidden="true" className={`story-back${index === active ? " on" : ""}`} style={{ backgroundImage: `url(/stories/${image}.jpg)` }} />)}
      <div className="story-dust" aria-hidden="true">{Array.from({ length: 16 }, (_, n) => <i key={n} style={{ "--n": n } as CSSProperties} />)}</div>

      <header>
        <h1>Every piece of gold has a story</h1>
        <p>Gold is not just an ornament. It’s a life-saving instrument.</p>
      </header>

      <div className="story-ring">
        {EXAMPLES.map(({ image, first, second }, index) => {
          let d = (index - active + total) % total;
          if (d > total / 2) d -= total;
          const style = { "--d": d, "--a": Math.abs(d), "--s": Math.sign(d), zIndex: 10 - Math.abs(d), opacity: Math.abs(d) > 2 ? 0 : 1, pointerEvents: Math.abs(d) > 2 ? "none" : "auto" } as CSSProperties;
          return <button key={image} type="button" className={`story-card${d === 0 ? " on" : ""}`} style={style} aria-label={`${first} ${second}`} tabIndex={Math.abs(d) > 2 ? -1 : 0} onPointerEnter={event => { if (event.pointerType === "mouse") setActive(index); }} onClick={() => setActive(index)}>
            <img className="story-blur" src={`/stories/${image}.jpg`} alt="" /><img className="story-photo" src={`/stories/${image}.jpg`} alt="" />
          </button>;
        })}
      </div>

      <div className="story-caption" key={active} aria-live="off">
        <h2>{current.first} <em>{current.second}</em></h2>
      </div>
      <div className="story-timer" aria-hidden="true"><i key={active} /></div>

      <form className="story-writer" onSubmit={e => { e.preventDefault(); onWrite("My gold story", line.trim() ? `Gold helped me when ${line.trim()}` : ""); }}>
        <label htmlFor="story-line">Now it’s your turn. Gold helped me when…</label>
        <div>
          <input id="story-line" value={line} maxLength={300} onChange={e => setLine(e.target.value)} placeholder="my daughter needed her college fee" />
          <button type="submit">Tell my story <ArrowRight size={18} /></button>
        </div>
      </form>
    </div>

  </div>;
}