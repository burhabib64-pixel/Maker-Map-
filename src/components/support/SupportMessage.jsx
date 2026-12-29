import { translateText, useLanguage } from '../../i18n/LanguageContext.jsx';
import { PLUGINS } from '../../config/plugins.js';

export default function SupportMessage({ plugin }) {
  useLanguage();
  const pluginMessage = PLUGINS[plugin]?.supportMessage
    ?? 'Maintaining integrations for future engines takes ongoing development work.';

  return (
    <div className="support-download-message">
      <p>{translateText("Procedural Terrains and its plugins are free and open source.")}</p>
      <p>{translateText(pluginMessage)}</p>
      <p>{translateText("Visit our website or reach out by email with feedback and questions.")}</p>
    </div>
  );
}
