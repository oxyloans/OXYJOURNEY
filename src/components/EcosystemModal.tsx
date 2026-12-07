import { useCallback, useEffect, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  Banknote,
  BriefcaseBusiness,
  Building2,
  Coins,
  GraduationCap,
  Handshake,
  Landmark,
  Layers3,
  Leaf,
  Network,
  RefreshCcw,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import "./EcosystemModal.css";

interface EcosystemModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const participants = [
  {
    title: "Lenders",
    copy: "Eligible individuals provide money for approved loans.",
    icon: Landmark,
  },
  {
    title: "Borrowers",
    copy: "Individuals or businesses receive funds and repay as agreed.",
    icon: Users,
  },
  {
    title: "Partners",
    copy: "They introduce lenders and borrowers and guide the process.",
    icon: Handshake,
  },
  {
    title: "Advocates",
    copy: "They handle loan documents and provide legal support.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Recovery Agents",
    copy: "They assist when a borrower does not repay on time.",
    icon: RefreshCcw,
  },
];

const loanVerticals = [
  {
    name: "OxyBricks",
    label: "Real estate finance",
    copy: "Loans for builders and eligible real-estate projects.",
    icon: Building2,
    tone: "amber",
  },
  {
    name: "OxyAbroad",
    label: "Education finance",
    copy: "Education loans for students studying overseas.",
    icon: GraduationCap,
    tone: "blue",
  },
  {
    name: "Drama.Money",
    label: "Creator finance",
    copy: "Loans for creators, artists and media professionals.",
    icon: Sparkles,
    tone: "rose",
  },
  {
    name: "Bridge Loans",
    label: "Agriculture finance",
    copy: "Short-term loans for farmers and agricultural needs.",
    icon: Leaf,
    tone: "green",
  },
  {
    name: "Unstoppable Loans",
    label: "Salaried finance",
    copy: "Loans designed for eligible salaried employees.",
    icon: BriefcaseBusiness,
    tone: "indigo",
  },
  {
    name: "OxyGold",
    label: "Secured finance",
    copy: "Secured loans based on eligible gold assets.",
    icon: Coins,
    tone: "gold",
  },
];

const delay = (value: string) => ({
  "--eco-delay": `${Math.min(Number.parseInt(value, 10), 160)}ms`,
}) as CSSProperties;

export default function EcosystemModal({ isOpen, onClose }: EcosystemModalProps) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (isOpen && event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    },
    [isOpen, onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown, isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="eco-modal" role="dialog" aria-modal="true" aria-labelledby="eco-modal-title">
      <button
        type="button"
        className="eco-modal__backdrop"
        onClick={onClose}
        aria-label="Close ecosystem presentation"
      />

      <section className="eco-modal__card">
        <header className="eco-modal__header">
          <div className="eco-modal__title-wrap">
            <span className="eco-modal__title-icon" aria-hidden="true">
              <Network size={20} />
            </span>
            <div>
              <span className="eco-modal__eyebrow">People, capital and opportunities—connected</span>
              <h2 id="eco-modal-title">OXY Global Ecosystem</h2>
            </div>
          </div>

          <button className="eco-modal__close" type="button" onClick={onClose} aria-label="Close ecosystem presentation">
            <X size={20} />
          </button>
        </header>

        <div className="eco-modal__body">
          <aside className="eco-modal__media" aria-label="Leadership video space">
            <div className="eco-modal__video-frame">
              <video
                className="eco-modal__video"
                controls
                playsInline
                preload="metadata"
                aria-label="Leadership message about the complete OXY ecosystem"
              >
                <source src="/media/oxy-ecosystem-story.mp4" type="video/mp4" />
                Your browser does not support the ecosystem leadership video.
              </video>
              <span className="eco-modal__video-badge">Leadership message · Full story</span>
            </div>
          </aside>

          <main className="eco-modal__story">
            <div className="eco-map" aria-label="How the complete OXYGlobal ecosystem connects">
              <section className="eco-map__stage eco-reveal" style={delay("140ms")} aria-labelledby="eco-stage-1">
                <header className="eco-map__stage-head"><span>01</span><div><small>Entry points</small><h4 id="eco-stage-1">Access the OXY ecosystem</h4></div></header>
                <div className="eco-map__entries">
                  <a className="eco-map__card eco-map__card--action" href="/br-loan-application?utm=tvradhakrishna">
                    <span className="eco-map__icon"><Layers3 size={19} /></span><div><strong>tvradhakrishna.com</strong><small className="eco-map__journey-badge eco-map__journey-badge--ui">UI-based journey</small></div><ArrowDown className="eco-map__action-arrow" size={16} />
                  </a>
                  <a className="eco-map__card eco-map__card--action" href="/br-loan-application?utm=OxyJourneys" aria-label="Open the OxyJourneys AI chat page">
                    <span className="eco-map__icon"><Sparkles size={19} /></span><div><strong>OxyJourneys</strong><small className="eco-map__journey-badge eco-map__journey-badge--ai">AI-based journey</small></div><ArrowDown className="eco-map__action-arrow" size={16} />
                  </a>
                </div>
              </section>

              <div className="eco-map__connector eco-reveal" style={delay("180ms")} aria-hidden="true"><span>Connect to the ecosystem</span><ArrowDown size={15} /></div>

              <section className="eco-map__stage eco-reveal" style={delay("220ms")} aria-labelledby="eco-stage-2">
                <header className="eco-map__stage-head"><span>02</span><div><small>Where OXY began</small><h4 id="eco-stage-2">Peer-to-peer lending through OxyLoans</h4></div></header>
                <p className="eco-map__stage-intro">Eligible individuals lend to eligible borrowers through OxyLoans.</p>
                <div className="eco-map__funding-flow eco-map__funding-flow--three">
                  <article tabIndex={0}><span><Landmark size={19} /></span><div><small>Provides the funds</small><strong>Individual lender</strong><p>Lends money for an approved requirement.</p></div></article>
                  <i aria-hidden="true">→</i>
                  <article tabIndex={0}><span><Network size={19} /></span><div><small>P2P platform</small><strong>OxyLoans</strong><p>Connects both parties for loans up to ₹10 lakh per PAN.</p></div></article>
                  <i aria-hidden="true">→</i>
                  <article tabIndex={0}><span><Users size={19} /></span><div><small>Receives and repays</small><strong>Individual borrower</strong><p>Receives the loan and repays as agreed.</p></div></article>
                </div>
              </section>

              <div className="eco-map__connector eco-reveal" style={delay("220ms")} aria-hidden="true"><span>As financial requirements grew</span><ArrowDown size={15} /></div>

              <section className="eco-map__stage eco-map__stage--funding eco-reveal" style={delay("300ms")} aria-labelledby="eco-stage-3">
                <header className="eco-map__stage-head"><span>03</span><div><small>Expanding the lending ecosystem</small><h4 id="eco-stage-3">OxyFinserv supports larger requirements</h4></div></header>
                <p className="eco-map__stage-intro eco-map__stage-intro--main">
                  <strong>Above ₹10 lakh</strong>
                  <span>Requirements use a wider financing network.</span>
                </p>
                <div className="eco-map__funding-flow eco-map__funding-flow--three">
                  <article tabIndex={0}><span><Banknote size={19} /></span><div><small>Larger requirement</small><strong>Above ₹10 lakh</strong><p>For individuals and businesses needing more capital.</p></div></article>
                  <i aria-hidden="true">→</i>
                  <article tabIndex={0}><span><Network size={19} /></span><div><small>Finance platform</small><strong>OxyFinserv</strong><p>Routes eligible requirements up to ₹5,000 crore.</p></div></article>
                  <i aria-hidden="true">→</i>
                  <article tabIndex={0}><span><Building2 size={19} /></span><div><small>Funding network</small><strong>Banks, NBFCs &amp; institutions</strong><p>Suitable institutions provide the required capital.</p></div></article>
                </div>
              </section>

              <div className="eco-map__connector eco-reveal" style={delay("380ms")} aria-hidden="true"><span>Supported by one accountable network</span><ArrowDown size={15} /></div>

              <section className="eco-map__stage eco-map__stage--route eco-reveal" style={delay("460ms")} aria-labelledby="eco-stage-4">
                <header className="eco-map__stage-head"><span>04</span><div><small>The people behind the ecosystem</small><h4 id="eco-stage-4">Five teams work together across OXY</h4></div></header>
                <p className="eco-map__stage-intro">Five teams connect, support and protect each loan relationship.</p>
                <div className="eco-map__people">
                  {participants.map(({ title, copy, icon: Icon }) => (<article key={title} tabIndex={0}><span><Icon size={17} /></span><strong>{title}</strong><small>{copy}</small></article>))}
                </div>
              </section>

              <div className="eco-map__connector eco-reveal" style={delay("540ms")} aria-hidden="true"><span>Built around different communities</span><ArrowDown size={15} /></div>

              <section className="eco-map__stage eco-reveal" style={delay("620ms")} aria-labelledby="eco-stage-5">
                <header className="eco-map__stage-head"><span>05</span><div><small>Specialist OXY ecosystems</small><h4 id="eco-stage-5">Focused platforms for different requirements</h4></div></header>
                <p className="eco-map__stage-intro">Each platform serves a specific borrowing requirement.</p>
                <div className="eco-map__products">
                  {loanVerticals.map(({ name, label, copy, icon: Icon, tone }) => (
                    <a className={`eco-map__product eco-map__product--${tone}`} key={name} href="https://www.oxyjourneys.com/br-loan-application?utm=OxyJourneys"><span><Icon size={19} /></span><div><small>{label}</small><strong>{name}</strong><p>{copy}</p></div></a>
                  ))}
                </div>
              </section>

              <div className="eco-map__connector eco-reveal" style={delay("700ms")} aria-hidden="true"><span>Connected across the group</span><ArrowDown size={15} /></div>

              <section className="eco-map__stage eco-reveal" style={delay("780ms")} aria-labelledby="eco-stage-6">
                <header className="eco-map__stage-head"><span>06</span><div><small>Across the group</small><h4 id="eco-stage-6">Shared technology and talent</h4></div></header>
                <p className="eco-map__stage-intro">Shared technology and talent support every OXY platform.</p>
                <div className="eco-map__foundation">
                  <article tabIndex={0}><small>Technology backbone</small><strong>OxyGlobal</strong><span>Builds shared digital systems and AI tools.</span></article>
                  <article tabIndex={0}><small>People backbone</small><strong>OxyTalent</strong><span>Finds and manages talent across the group.</span></article>
                </div>
              </section>
            </div>
          </main>
        </div>
      </section>
    </div>,
    document.body,
  );
}
