import { translateText, useLanguage } from '../../i18n/LanguageContext.jsx';
import { ExternalLink, Globe2, Mail } from 'lucide-react';
import { AUTHOR_EMAIL, AUTHOR_PORTFOLIO_URL } from '../../constants/app.js';
import { trackPluginEvent } from '../../services/pluginAnalytics.js';

export default function KofiEmbed({ download }) {
  useLanguage();

  return (
    <div className="support-kofi">
      <a
        className="support-kofi-fallback"
        href={AUTHOR_PORTFOLIO_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackPluginEvent('support_kofi_clicked', download)}
      >
        <Globe2 size={13} aria-hidden />{translateText(" Visit website ")}<ExternalLink size={12} aria-hidden />
      </a>
      <a
        className="support-kofi-fallback"
        href={`mailto:${AUTHOR_EMAIL}`}
      >
        <Mail size={13} aria-hidden />{` ${AUTHOR_EMAIL}`}
      </a>
    </div>
  );
}
