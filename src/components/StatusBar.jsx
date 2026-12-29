import { translateText, useLanguage } from '../i18n/LanguageContext.jsx';
import { useLiveMetrics } from '../state/LiveMetricsStore.js';
import MatrixSpinner from './matrix/MatrixSpinner.jsx';

function fmtTris(n) {
  return n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : `${(n / 1e3).toFixed(0)}K`;
}

const PLAYER_STATE_LABELS = {
  grounded: 'Grounded',
  falling: 'Falling',
  swimming: 'Swimming',
  underwater: 'Underwater',
  flying: 'Flying',
  stalling: 'Stalling',
};

export default function StatusBar({
  status, bgWork, gpu, liveMetrics, worldMode, qualityPreset, exploreMode, playerMode,
  perfOpen, onPerfToggle,
}) {
  useLanguage();
  const { stats, infiniteStats, playerState } = useLiveMetrics(liveMetrics);
  const exploring = playerMode || exploreMode === 'plane';
  return (
    <footer id="statusbar">
      <div className="sb-group sb-group-primary">
        <span className={`status-dot${status.busy ? ' busy' : ''}`} />
        <span className="sb-status">{translateText(status.text)}</span>
        <span className="sb-sep sb-desktop-only" aria-hidden="true" />
        <span className="sb-desktop-only">{translateText("GPU: ")}{translateText(gpu)}</span>
        {exploring && playerState && (
          <>
            <span className="sb-sep sb-desktop-only" aria-hidden="true" />
            <span className={`player-state player-state-${playerState} sb-desktop-only`}>
              {translateText(PLAYER_STATE_LABELS[playerState] ?? playerState)}
            </span>
          </>
        )}
        {worldMode === 'infinite' && infiniteStats && (
          <>
            <span className="sb-sep sb-desktop-only" aria-hidden="true" />
            <span className="sb-desktop-only">{translateText("Visible: ")}{translateText(infiniteStats.visibleChunks ?? infiniteStats.chunks)} / {translateText(infiniteStats.chunks)}
            </span>
            <span className="sb-sep sb-desktop-only" aria-hidden="true" />
            <span className="sb-desktop-only">{translateText("Speed: ")}{translateText(infiniteStats.speed)}{translateText(" u/s")}</span>
            {qualityPreset && (
              <>
                <span className="sb-sep sb-desktop-only" aria-hidden="true" />
                <span className="sb-quality sb-desktop-only">{translateText(qualityPreset)}</span>
              </>
            )}
          </>
        )}
        {worldMode === 'planet' && (
          <>
            <span className="sb-sep sb-desktop-only" aria-hidden="true" />
            <span className="sb-desktop-only">{translateText("Planet")}</span>
            {infiniteStats && (
              <>
                <span className="sb-sep sb-desktop-only" aria-hidden="true" />
                <span className="sb-desktop-only">{translateText("Visible: ")}{translateText(infiniteStats.visibleChunks)} / {translateText(infiniteStats.chunks)}
                </span>
              </>
            )}
          </>
        )}
      </div>
      <div className="sb-group sb-group-stats">
        {bgWork && (
          <>
            <span className="sb-bgwork" title={translateText("Full-detail shaders are compiling in the background — brief hiccups are normal until this finishes")}>
              <MatrixSpinner size={12} minimal className="sb-bgwork-spinner" />
              {translateText(bgWork)}
            </span>
            <span className="sb-sep" aria-hidden="true" />
          </>
        )}
        <span className="sb-tris">{translateText("Triangles: ")}{translateText(fmtTris(stats.triangles))}</span>
        <span className="sb-sep sb-desktop-only" aria-hidden="true" />
        <span className="sb-desktop-only">{translateText("Draw Calls: ")}{translateText(stats.drawCalls)}</span>
        <span className="sb-sep" />
        <button
          type="button"
          className={`fps-badge fps-badge-btn${stats.fps > 0 && stats.fps < 30 ? ' low' : ''}${perfOpen ? ' is-open' : ''}`}
          onClick={onPerfToggle}
          title={translateText("Performance details (Ctrl/Cmd+Shift+P)")}
          aria-expanded={!!perfOpen}
          aria-label={translateText(`${stats.fps} FPS — open performance details`)}
        >
          {translateText(stats.fps)}{translateText(" FPS")}</button>
      </div>
    </footer>
  );
}
import React from 'react';

