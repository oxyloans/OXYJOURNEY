import { useEffect, useState } from "react";
import EcosystemModal from "./EcosystemModal";
import LenderInvestorModal from "./LenderInvestorModal";
import { useLanguage } from "../i18n/LanguageContext";
import "./LoanPromotionCard.css";

export default function LoanPromotionCard() {
  const { t } = useLanguage();
  const [ecosystemOpen, setEcosystemOpen] = useState(
    () => window.location.hash === "#oxy-ecosystem",
  );
  const [lenderInvestorOpen, setLenderInvestorOpen] = useState(false);
  const ecosystemHref = `${window.location.pathname}${window.location.search}#oxy-ecosystem`;

  useEffect(() => {
    const handleHashChange = () => {
      setEcosystemOpen(window.location.hash === "#oxy-ecosystem");
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const openEcosystem = () => {
    window.history.pushState({}, "", ecosystemHref);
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
            <section className="oxl-promo__panel" aria-labelledby="oxl-promo-title">
            <div className="oxl-promo__copy">
              <span className="oxl-promo__eyebrow">
                <i aria-hidden="true" />
                {t("Our primary business", "మా ప్రధాన వ్యాపారం")}
              </span>
              <h2 id="oxl-promo-title" className="oxl-promo__amount">
                <span>{t("Loans", "లోన్స్")}</span>
              </h2>
              <p className="oxl-promo__rate oxl-promo__rate--placeholder" aria-hidden="true">&nbsp;</p>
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
                  onClick={openEcosystem}
                  aria-label="Show the OXY ecosystem link"
                >
                  <span aria-hidden="true">i</span>
                  <strong>{t("Explore OXY Global Ecosystem", "OXY గ్లోబల్ ఎకోసిస్టమ్‌ను అన్వేషించండి")}</strong>
                </button>
              </div>

            </div>
            </section>

            <section className="oxl-promo__panel oxl-promo__panel--invest" aria-labelledby="oxl-invest-title">
              <div className="oxl-promo__copy">
                <span className="oxl-promo__eyebrow">
                  <i aria-hidden="true" />
                  {t("Our investment business", "మా పెట్టుబడి వ్యాపారం")}
                </span>
                <h2 id="oxl-invest-title" className="oxl-promo__amount">
                  <span>{t("Lend / Invest", "లెండ్ / ఇన్వెస్ట్")}</span>
                </h2>
                <p className="oxl-promo__rate">
                  <span>{t("Earn up to", "గరిష్ఠంగా")}</span>
                  <strong>1.75%</strong>
                  <small>{t("monthly", "నెలకు")}</small>
                  <b aria-hidden="true">·</b>
                  <strong>24%</strong>
                  <small>{t("yearly", "ఏటా")}</small>
                </p>
                <p className="oxl-promo__intro">
                  <span>{t("From", "నుండి")}</span>
                  <strong>₹500</strong>
                  <small>{t("to", "వరకు")}</small>
                  <strong>{t("₹500 Crore", "₹500 కోట్లు")}</strong>
                </p>
              </div>
              <div className="oxl-promo__actions">
                <div className="oxl-promo__action-row">
                  <a href="https://www.user.oxyloans.com/register" target="_blank" rel="noopener noreferrer" className="oxl-promo__action" aria-label="Start lending or investing (opens in a new tab)">
                    {t("Start Lend / Invest", "లెండ్ / ఇన్వెస్ట్ ప్రారంభించండి")} <span aria-hidden="true">↗</span>
                  </a>
                  <button type="button" className="oxl-promo__info oxl-promo__info--invest" onClick={() => setLenderInvestorOpen(true)} aria-label="Explore lenders and investors">
                    <span aria-hidden="true">i</span>
                    <strong>{t("Explore Lenders & Investors", "లెండర్లు మరియు ఇన్వెస్టర్లను అన్వేషించండి")}</strong>
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </aside>

      <EcosystemModal
        isOpen={ecosystemOpen}
        onClose={closeEcosystem}
      />
      <LenderInvestorModal
        isOpen={lenderInvestorOpen}
        onClose={() => setLenderInvestorOpen(false)}
      />
    </>
  );
}
