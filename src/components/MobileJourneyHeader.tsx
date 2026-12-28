import { LOGO } from "../data/journeyData";
import PageNavigation from "./PageNavigation";
import { MenuIcon } from "./JourneyIcons";

type MobileJourneyHeaderProps = {
  onOpenMenu: () => void;
  activeLabel: string;
  onNewChat?: () => void;
  busy?: boolean;
};

export default function MobileJourneyHeader({
  onOpenMenu,
  activeLabel,
  onNewChat,
  busy = false,
}: MobileJourneyHeaderProps) {
  return (
    <header className="oxj-mobile-header">
      <div className="oxj-mobile-header-left">
        <button
          type="button"
          className="oxj-mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open journey menu"
          title="Open journey menu"
        >
          <MenuIcon />
        </button>

        <div className="oxj-mobile-brand-copy">
          <a href="/" className="oxj-mobile-logo-link" aria-label="OXY Journeys Home">
            <img src={LOGO} width={340} height={63} decoding="async" alt="OXY Journeys" />
          </a>
          <span className="oxj-mobile-active-label">{activeLabel}</span>
        </div>
      </div>

      <div className="oxj-mobile-header-actions">
        {onNewChat && (
          <button
            type="button"
            className="oxj-mobile-action-btn oxj-mobile-new-chat-btn"
            onClick={onNewChat}
            disabled={busy}
            aria-label="Start a new chat"
            title="Start a new chat"
          >
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
            </svg>
            <span className="oxj-mobile-btn-text">New chat</span>
          </button>
        )}
      </div>
      <PageNavigation page="dashboard" />
    </header>
  );
}

