import { useEffect, useState, type MouseEvent } from "react";
import EcosystemModal from "./EcosystemModal";
import { useLanguage } from "../i18n/LanguageContext";
import "./LoanPromotionCard.css";

export default function LoanPromotionCard() {
  const { t } = useLanguage();
  const [ecosystemOpen, setEcosystemOpen] = useState(
    () => window.location.hash === "#oxy-ecosystem",
  );
  const [ecosystemLinkOpen, setEcosystemLinkOpen] = useState(false);
  const ecosystemHref = `${window.location.pathname}${window.location.search}#oxy-ecosystem`;
  const ecosystemDisplayUrl = "oxyjourneys.com";

  useEffect(() => {
    const handleHashChange = () => {
      setEcosystemOpen(window.location.hash === "#oxy-ecosystem");
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const openEcosystem = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    window.history.pushState({}, "", ecosystemHref);
    setEcosystemLinkOpen(false);
    setEcosystemOpen(true);
  };

  const closeEcosystem = () => {
    if (window.location.hash === "#oxy-ecosystem") {
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    setEcosystemOpen(false);
  };

  return (
    <>
      <aside className="oxl-promo" aria-labelledby="oxl-promo-title">
        <div className="oxl-promo__surface">
          <span
            className="oxl-promo__glow oxl-promo__glow--left"
            aria-hidden="true"
          />
          <span
            className="oxl-promo__glow oxl-promo__glow--right"
            aria-hidden="true"
          />

          <div className="oxl-promo__content">
            <div className="oxl-promo__copy">
              <span className="oxl-promo__eyebrow">
                <i aria-hidden="true" />
                {t("Our primary business", "మా ప్రధాన వ్యాపారం")}
              </span>
              <h2 id="oxl-promo-title" className="oxl-promo__amount">
                <span>{t("Loans", "లోన్స్")}</span>
              </h2>
              <p className="oxl-promo__intro">
                <span>{t("From", "నుండి")}</span>
                <strong>₹5,000</strong>
                <small>{t("to", "వరకు")}</small>
                <strong>{t("₹5,000 Crore", "₹5,000 కోట్లు")}</strong>
              </p>
            </div>

            <div className="oxl-promo__actions">
              <div className="oxl-promo__action-row">
                <button
                  type="button"
                  className="oxl-promo__action"
                  onClick={() => {
                    window.location.href = "/br-loan-application?utm=OxyJourneys";
                  }}
                  aria-label="Apply for an OXYLoans loan"
                >
                  {t("Apply Now", "ఇప్పుడే దరఖాస్తు చేయండి")}
                </button>
                <button
                  type="button"
                  className="oxl-promo__info"
                  onClick={() => setEcosystemLinkOpen((open) => !open)}
                  aria-label="Show the OXY ecosystem link"
                  aria-expanded={ecosystemLinkOpen}
                  aria-controls="oxl-ecosystem-link"
                >
                  <span aria-hidden="true">i</span>
                </button>
              </div>

              {ecosystemLinkOpen && (
                <div id="oxl-ecosystem-link" className="oxl-promo__link-card">
                  <span>Complete OXY Ecosystem</span>
                  <a href={ecosystemHref} onClick={openEcosystem}>
                    <span className="oxl-promo__link-copy">
                      <strong>Explore the OXY ecosystem</strong>
                      <small>{ecosystemDisplayUrl}</small>
                    </span>
                    <span className="oxl-promo__link-action">Open</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      <EcosystemModal
        isOpen={ecosystemOpen}
        onClose={closeEcosystem}
      />
    </>
  );
}
