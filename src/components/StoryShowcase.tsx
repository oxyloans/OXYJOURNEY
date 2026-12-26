import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { translateUiText, useLanguage } from "../i18n/LanguageContext";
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
  const { isTelugu, t } = useLanguage();
  const [active, setActive] = useState(0);
  const total = EXAMPLES.length;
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
          <h1>{t("Every piece of gold has a story", "ప్రతి బంగారు ముక్కకు ఒక కథ ఉంటుంది")}</h1>
        <p>{t("Gold is not just an ornament. It’s a life-saving instrument.", "బంగారం కేవలం ఆభరణం కాదు. అది జీవితాన్ని కాపాడే సాధనం.")}</p>
      </header>

      <div className="story-ring">
        {EXAMPLES.map(({ image, first, second }, index) => {
          let d = (index - active + total) % total;
          if (d > total / 2) d -= total;
          const style = { "--d": d, "--a": Math.abs(d), "--s": Math.sign(d), zIndex: 10 - Math.abs(d), opacity: Math.abs(d) > 2 ? 0 : 1, pointerEvents: Math.abs(d) > 2 ? "none" : "auto" } as CSSProperties;
          const firstLabel = isTelugu ? translateUiText(first) : first;
          const secondLabel = isTelugu ? translateUiText(second) : second;
          return <button key={image} type="button" className={`story-card${d === 0 ? " on" : ""}`} style={style} aria-label={`${firstLabel} ${secondLabel}`} tabIndex={Math.abs(d) > 2 ? -1 : 0} onPointerEnter={event => { if (event.pointerType === "mouse") setActive(index); }} onClick={() => setActive(index)}>
            <img className="story-blur" src={`/stories/${image}.jpg`} alt="" /><img className="story-photo" src={`/stories/${image}.jpg`} alt="" />
          </button>;
        })}
      </div>

      <div className="story-caption" key={active} aria-live="off">
        <h2>{isTelugu ? translateUiText(current.first) : current.first} <em>{isTelugu ? translateUiText(current.second) : current.second}</em></h2>
      </div>
      <div className="story-timer" aria-hidden="true"><i key={active} /></div>

      <div className="story-writer">
        <button type="button" onClick={() => onWrite(t("My gold story", "నా బంగారు కథ"), "")}>{t("Tell my story", "నా కథ చెప్పండి")} <ArrowRight size={18} /></button>
      </div>
    </div>

  </div>;
}
