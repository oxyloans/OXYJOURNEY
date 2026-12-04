import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Banknote, Building2, BriefcaseBusiness, CircleDollarSign, Gem, HandCoins, Landmark, Network, Rocket, ShieldCheck, TrendingUp, UserRound, UsersRound, X, type LucideIcon } from "lucide-react";
import "./LoanPromotionCard.css";

type Partner = { title: string; copy: string; icon: LucideIcon };

const lending: Partner[] = [
  { title: "Individual Lenders", copy: "Eligible individuals lending through the OxyLoans P2P platform.", icon: UserRound },
  { title: "HNI Lenders", copy: "High-net-worth individuals lending larger amounts across loans.", icon: Gem },
  { title: "Corporate Lenders", copy: "Companies deploying surplus treasury funds into structured lending.", icon: Building2 },
  { title: "Banks", copy: "Banking partners supporting eligible retail and business requirements.", icon: Landmark },
  { title: "NBFCs", copy: "Non-banking finance companies seeking lending partnerships.", icon: Banknote },
  { title: "Institutional Lenders", copy: "Funds and institutions deploying capital through structured routes.", icon: BriefcaseBusiness },
];

const investors: Partner[] = [
  { title: "Angel Investors", copy: "Early-stage investors backing promising founders and ideas.", icon: HandCoins },
  { title: "Venture Capital", copy: "VC firms funding scalable, technology-led businesses.", icon: TrendingUp },
  { title: "Private Equity", copy: "PE firms investing in established, growing businesses.", icon: CircleDollarSign },
  { title: "Family Offices", copy: "Family-managed capital seeking long-term opportunities.", icon: UsersRound },
  { title: "Strategic Investors", copy: "Industry partners bringing capital, expertise and market access.", icon: Network },
  { title: "Corporate Venture Capital", copy: "Corporate investment arms backing aligned startups.", icon: Rocket },
];

export default function LenderInvestorModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    window.setTimeout(() => closeRef.current?.focus(), 0);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [isOpen, onClose]);
  if (!isOpen || typeof document === "undefined") return null;
  return createPortal(
    <div className="lim-backdrop" role="dialog" aria-modal="true" aria-labelledby="lim-title">
      <button type="button" className="lim-backdrop__close" aria-label="Close lender and investor options" onClick={onClose} />
      <section className="lim-card">
        <header className="lim-header">
          <div className="lim-heading"><span className="lim-heading__icon"><Banknote size={19} /></span><div><small>Capital partners across the OXY ecosystem</small><h2 id="lim-title">Lend or invest with us</h2></div></div>
          <button ref={closeRef} type="button" className="lim-close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        </header>
        <div className="lim-body">
          <PartnerGroup title="Provide capital for eligible loans" eyebrow="Lending partners" items={lending} accent="teal" />
          <PartnerGroup title="Back businesses and growth opportunities" eyebrow="Investment partners" items={investors} accent="violet" />
          <div className="lim-cta"><div className="lim-cta__copy"><ShieldCheck size={19} /><div><strong>₹500 to ₹500 Crore opportunities</strong><span>Earn up to 1.75% monthly or up to 24% yearly.</span></div></div><a href="https://www.user.oxyloans.com/register" target="_blank" rel="noopener noreferrer">Start Lend / Invest <ArrowUpRight size={15} /></a></div>
        </div>
      </section>
    </div>,
    document.body,
  );
}

function PartnerGroup({ title, eyebrow, items, accent }: { title: string; eyebrow: string; items: Partner[]; accent: "teal" | "violet" }) {
  return <section className={`lim-group lim-group--${accent}`}><div className="lim-group__heading"><span>{eyebrow}</span><h3>{title}</h3></div><div className="lim-grid">{items.map(({ title: itemTitle, copy, icon: Icon }) => <article className="lim-item" key={itemTitle}><span><Icon size={17} /></span><div><strong>{itemTitle}</strong><p>{copy}</p></div></article>)}</div></section>;
}
