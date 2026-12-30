import React from 'react';
import { Bell, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

interface LiveEventTickerProps {
  onFocusTarget: (x: number, z: number, customerId?: string) => void;
}

export const LiveEventTicker: React.FC<LiveEventTickerProps> = ({ onFocusTarget }) => {
  const ticker = useGameStore((st) => st.snapshot.ticker);
  const tickerState = useGameStore((st) => st.tickerState);
  const setTickerState = useGameStore((st) => st.setTickerState);
  const openPanel = useGameStore((st) => st.openPanel);
  const setSelectedEntity = useGameStore((st) => st.setSelectedEntity);
  const isBuildMode = useGameStore((st) => st.isBuildMode);
  const hasPathWarning = useGameStore((st) => st.snapshot.hasPathWarning);
  const pathWarningText = useGameStore((st) => st.snapshot.pathWarningText);

  const latest = ticker[0];

  const handleClickEvent = (ev: (typeof ticker)[number]) => {
    if (ev.focusTarget?.x !== undefined && ev.focusTarget?.z !== undefined) {
      onFocusTarget(ev.focusTarget.x, ev.focusTarget.z, ev.focusTarget.id);
      if (ev.focusTarget.type === 'customer' && ev.focusTarget.id) {
        setSelectedEntity({ type: 'customer', id: ev.focusTarget.id });
      }
    }
  };

  if (tickerState === 'minimized') {
    return (
      <div className="ticker-row">
        <button
          className="bistro-hud-panel ticker-bar"
          style={{ minWidth: 'auto', padding: '0 10px', cursor: 'pointer' }}
          onClick={() => setTickerState('compact')}
        >
          <Bell size={13} color="#f5dda4" />
          <span style={{ fontSize: 11, color: '#f5dda4' }}>通知 ({ticker.length})</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`ticker-row${isBuildMode ? ' in-build' : ''}`}>
      <div className="ticker-left-slot">
        {latest && (
          <div className={`bistro-hud-panel ticker-bar ${latest.severity}`}>
            <span className="ticker-time">{latest.timestamp}</span>
            <span
              className="ticker-msg"
              title={latest.message}
              onClick={() => handleClickEvent(latest)}
            >
              {latest.message}
            </span>
            {latest.quickAction && (
              <button
                className="ticker-btn"
                onClick={() => openPanel(latest.quickAction!.panel)}
              >
                {latest.quickAction.label}
              </button>
            )}
            <button
              className="ticker-btn"
              onClick={() => setTickerState(tickerState === 'expanded' ? 'compact' : 'expanded')}
              title="展開通知記錄"
            >
              {tickerState === 'expanded' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            <button
              className="ticker-btn"
              onClick={() => setTickerState('minimized')}
              title="縮小通知"
            >
              <X size={11} />
            </button>
          </div>
        )}

        {tickerState === 'expanded' && (
          <div className="bistro-hud-panel ticker-history folio-scroll">
            {ticker.map((ev) => (
              <div
                key={ev.id}
                className={`ticker-history-item ${ev.severity}`}
                onClick={() => handleClickEvent(ev)}
                style={{ cursor: ev.focusTarget ? 'pointer' : 'default' }}
              >
                <span className="ticker-time">{ev.timestamp}</span>
                <span style={{ flex: 1, color: '#f5ece0' }}>{ev.message}</span>
                {ev.quickAction && (
                  <button
                    className="ticker-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPanel(ev.quickAction!.panel);
                    }}
                  >
                    {ev.quickAction.label}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right slot: Live Build Stats Pill OR Path Warning */}
      {(isBuildMode || hasPathWarning) && <BuildStatsPillInline warning={pathWarningText} />}
    </div>
  );
};

const BuildStatsPillInline: React.FC<{ warning: string | null }> = ({ warning }) => {
  const s = useGameStore((st) => st.snapshot);
  return (
    <div className="bistro-hud-panel build-stats-pill">
      <span>座位 <strong className="tabular" style={{ color: '#f5dda4' }}>{s.decor.seats}席</strong></span>
      <span>高級 <strong className="tabular" style={{ color: '#f5dda4' }}>{s.decor.luxury}</strong></span>
      <span>流行 <strong className="tabular" style={{ color: '#6ea8dc' }}>{s.decor.trendiness}</strong></span>
      <span>氣氛 <strong className="tabular" style={{ color: '#68d08f' }}>{s.decor.atmosphere}</strong></span>
      <span>爐口 <strong className="tabular" style={{ color: '#f5dda4' }}>{s.decor.burnerSlots}</strong></span>
      {warning && (
        <span style={{ color: '#ff8278', fontWeight: 700 }}>⚠ {warning}</span>
      )}
    </div>
  );
};
