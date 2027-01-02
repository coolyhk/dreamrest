import React, { useEffect, useRef } from 'react';
import { VolumeX } from 'lucide-react';
import { getNationPortrait } from '../../art/customerPortraits';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import { simInstance, useGameStore } from '../../store/gameStore';

export const StoryDialogueModal: React.FC = () => {
  const showTitleScreen = useGameStore((st) => st.showTitleScreen);
  const activeDialogue = useGameStore((st) => st.snapshot.activeDialogue);
  const dayPhase = useGameStore((st) => st.snapshot.dayPhase);
  const cash = useGameStore((st) => st.snapshot.cash);
  const gameMode = useGameStore((st) => st.snapshot.gameMode);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  const prevSpeedRef = useRef<0 | 1 | 2 | 4>(0);
  const isVisible = !showTitleScreen && Boolean(activeDialogue) && dayPhase !== 'DAILY_SETTLEMENT';

  useEffect(() => {
    if (!isVisible) return;
    prevSpeedRef.current = simInstance.speed;
    if (simInstance.speed > 0) {
      simInstance.setSpeed(0);
      syncSnapshot();
    }
    return () => {
      if (prevSpeedRef.current > 0 && simInstance.speed === 0) {
        const restore = prevSpeedRef.current;
        prevSpeedRef.current = 0;
        simInstance.setSpeed(restore);
        syncSnapshot();
      }
    };
  }, [isVisible, syncSnapshot]);

  if (!isVisible || !activeDialogue) return null;

  const portraitUrl =
    (SHOWCASE_ART as Record<string, string>)[activeDialogue.portraitKey] ??
    getNationPortrait(activeDialogue.portraitKey);

  const handleResolve = (choiceId?: string) => {
    audioEngine.playSfx('ui_click');
    const ok = simInstance.resolveDialogue(activeDialogue.id, choiceId);
    if (!ok) {
      audioEngine.playSfx('build_invalid');
      showToast('目前資金不足，無法選擇此項');
      return;
    }
    syncSnapshot();
  };

  const handleMuteStory = () => {
    audioEngine.playSfx('ui_click');
    simInstance.setStoryMuted(true);
    syncSnapshot();
    showToast('已靜音劇情彈窗，後續將改以頂部快報顯示');
  };

  const hasChoices = Boolean(activeDialogue.choices && activeDialogue.choices.length > 0);

  return (
    <div className="story-dialogue-backdrop" role="dialog" aria-modal="true" aria-labelledby="story-dialogue-title">
      <div className="bistro-parchment story-dialogue-modal">
        <div className="story-top-row">
          <span className="story-badge-pill">{activeDialogue.badge ?? (activeDialogue.kind === 'story' ? '商圈劇情' : '突發事件')}</span>
          <button
            type="button"
            className="story-mute-btn"
            onClick={handleMuteStory}
            title="靜音後續劇情彈窗"
          >
            <VolumeX size={13} />
            <span>靜音劇情</span>
          </button>
        </div>

        <div className="story-speaker-row">
          <img src={portraitUrl} alt={activeDialogue.speakerName} className="story-portrait" />
          <div className="story-speaker-meta">
            <div className="story-speaker-name">{activeDialogue.speakerName}</div>
            <div className="story-speaker-role">{activeDialogue.speakerRole}</div>
            <h3 id="story-dialogue-title" className="story-title">{activeDialogue.title}</h3>
          </div>
        </div>

        <div className="story-lines">
          {activeDialogue.lines.map((line, i) => (
            <p key={i} className="story-line">{line}</p>
          ))}
        </div>

        {hasChoices ? (
          <div className="story-choice-grid">
            {activeDialogue.choices!.map((choice) => {
              const cashLocked = Boolean(choice.requireCash && gameMode !== 'sandbox' && cash < choice.requireCash);
              const toneClass = choice.tone ? `tone-${choice.tone}` : 'tone-neutral';
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={`story-choice-card ${toneClass}`}
                  disabled={cashLocked}
                  onClick={() => handleResolve(choice.id)}
                >
                  <div className="story-choice-label">{choice.label}</div>
                  <div className="story-choice-hint">{choice.hint}</div>
                  {cashLocked && choice.requireCash && (
                    <div className="story-choice-req">
                      需資金 ${choice.requireCash.toLocaleString()}（目前 ${cash.toLocaleString()}）
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="story-single-action">
            <button type="button" className="btn-brass story-continue-btn" onClick={() => handleResolve()}>
              繼續營業
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
