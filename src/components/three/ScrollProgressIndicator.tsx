import React from 'react';
import type { SceneStage } from './types';

interface ScrollProgressIndicatorProps {
  stages: SceneStage[];
  activeIndex: number;
  trackFillRef: React.RefObject<HTMLDivElement | null>;
  onSelectStage: (stageIndex: number) => void;
  onSkipToContent: () => void;
}

export const ScrollProgressIndicator: React.FC<ScrollProgressIndicatorProps> = ({
  stages,
  activeIndex,
  trackFillRef,
  onSelectStage,
  onSkipToContent,
}) => {
  return (
    <>
      {/* Desktop Chapter Rail */}
      <nav
        className="kj3d-rail"
        aria-label="Story chapter navigation"
      >
        <div className="kj3d-rail__track">
          <div
            ref={trackFillRef}
            className="kj3d-rail__track-fill"
            style={{ height: '0%' }}
          />
        </div>

        <ul className="kj3d-rail__list">
          {stages.map((stage, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;
            return (
              <li key={stage.id}>
                <button
                  type="button"
                  onClick={() => onSelectStage(idx)}
                  className={`kj3d-rail__item ${isActive ? 'is-active' : ''} ${isPast ? 'is-past' : ''}`}
                  aria-label={`Jump to Scene ${stage.sceneNumber}: ${stage.shortTitle}`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className="kj3d-rail__label">
                    {stage.sceneNumber} · {stage.shortTitle}
                  </span>
                  <span className="kj3d-rail__dot" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Compact Bar + Scroll Guidance */}
      <div className="kj3d-bottom-hud">
        <div className="kj3d-bottom-hud__dots" aria-label={`Scene ${activeIndex + 1} of ${stages.length}`}>
          {stages.map((stage, idx) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(idx)}
              className={`kj3d-hud-bar ${idx === activeIndex ? 'is-active' : ''} ${idx < activeIndex ? 'is-past' : ''}`}
              aria-label={`Go to ${stage.shortTitle}`}
            />
          ))}
        </div>

        <div className="kj3d-bottom-hud__right">
          {activeIndex < stages.length - 1 ? (
            <span className="kj3d-scroll-cue">
              SCROLL TO CONTINUE <span aria-hidden="true">↓</span>
            </span>
          ) : (
            <span className="kj3d-scroll-cue">EXPERIENCE COMPLETE</span>
          )}
          <button
            type="button"
            onClick={onSkipToContent}
            className="kj3d-skip-btn"
            aria-label="Scroll past 3D experience to full website sections"
          >
            Full Website ↓
          </button>
        </div>
      </div>
    </>
  );
};
