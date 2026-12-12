import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { preparation } from '@/data/landingContent';
import { DEMO_VIDEO_DURATION_SEC, SCENE_STAGES } from '@/components/three/SceneContent';
import { useScrollReveal } from './useScrollReveal';
import './video-experience.css';

const PREP_START_SEC = 5.2;
const PREP_END_SEC = 20.6;

interface PrepChapterTab {
  id: string;
  label: string;
  timeSec: number;
  fullStory?: boolean;
}

const PREP_TABS: PrepChapterTab[] = [
  { id: 'packet-open', label: '1. Packet Open', timeSec: 5.2 },
  { id: 'pour-mix', label: '2. Pour & Mix', timeSec: 8.2 },
  { id: 'steam-set', label: '3. Stir & Steam', timeSec: 13.0 },
  { id: 'slice-serve', label: '4. Slice & Serve', timeSec: 17.2 },
  { id: 'full-story', label: 'Full Video', timeSec: 0.0, fullStory: true },
];

// Maps each of the 5 preparation guide steps to the exact timestamp in the preparation video
const STEP_TIME_MAP: Record<number, number> = {
  1: 5.2,   // Gather Ingredients -> Packet Open
  2: 8.4,   // Mix the Powder -> Powder & Milk going in
  3: 11.4,  // Add Sweetener -> Fresh milk & blending in vessel
  4: 13.5,  // Steam to Set -> Stirring & gentle aromatic steam
  5: 17.5,  // Cool & Serve -> Slicing & plating Junnu
};

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

const PreparationGuide: React.FC = () => {
  const ref = useScrollReveal();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [prepLoopMode, setPrepLoopMode] = useState(true);
  const [activeStepNum, setActiveStepNum] = useState<number>(1);
  const [stageLabel, setStageLabel] = useState<string>('03 · PACKET OPEN');
  const [duration, setDuration] = useState<number>(DEMO_VIDEO_DURATION_SEC);
  const userPausedRef = useRef(false);
  const hasInitializedTimeRef = useRef(false);

  const syncUiFromTime = useCallback((t: number, dur: number) => {
    const safeDur = dur > 0 ? dur : DEMO_VIDEO_DURATION_SEC;
    const pct = Math.max(0, Math.min(100, (t / safeDur) * 100));
    if (scrubFillRef.current) {
      scrubFillRef.current.style.width = `${pct.toFixed(2)}%`;
    }
    if (timeLabelRef.current) {
      timeLabelRef.current.textContent = `${formatSec(t)} / ${formatSec(safeDur)}`;
    }

    const p = t / safeDur;
    let currentStage = SCENE_STAGES[0];
    for (let i = 0; i < SCENE_STAGES.length; i++) {
      if (p >= SCENE_STAGES[i].start - 0.004) {
        currentStage = SCENE_STAGES[i];
      }
    }
    setStageLabel(currentStage.eyebrow);

    let stepNum = 1;
    if (t >= 17.0) stepNum = 5;
    else if (t >= 13.0) stepNum = 4;
    else if (t >= 10.6) stepNum = 3;
    else if (t >= 8.2) stepNum = 2;
    else stepNum = 1;
    setActiveStepNum(stepNum);
  }, []);

  // Auto-start preparation demo video at "Packet Open" when visitor reaches #preparation
  useEffect(() => {
    const el = sectionRef.current;
    const video = videoRef.current;
    if (!el || !video) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        if (visible && !userPausedRef.current) {
          video.muted = true;
          if (!hasInitializedTimeRef.current) {
            hasInitializedTimeRef.current = true;
            if (video.currentTime < PREP_START_SEC) {
              video.currentTime = PREP_START_SEC;
            }
          }
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {});
        } else if (!visible && !video.paused) {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Smooth scrub progress + prep-segment looping when in Prep Demo mode
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video) {
        if (prepLoopMode && video.currentTime >= PREP_END_SEC) {
          video.currentTime = PREP_START_SEC;
        }
        syncUiFromTime(video.currentTime, video.duration || duration);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, prepLoopMode, duration, syncUiFromTime]);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.muted = true;
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      userPausedRef.current = true;
      video.pause();
      setIsPlaying(false);
    }
  }, []);

  const jumpToTime = useCallback(
    (timeSec: number, enableFullStory = false) => {
      const video = videoRef.current;
      if (!video) return;
      userPausedRef.current = false;
      hasInitializedTimeRef.current = true;
      setPrepLoopMode(!enableFullStory);
      const safeDur = video.duration || DEMO_VIDEO_DURATION_SEC;
      const target = Math.max(0, Math.min(safeDur, timeSec));
      video.currentTime = target;
      syncUiFromTime(target, safeDur);
      video.muted = true;
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    },
    [syncUiFromTime]
  );

  const handleScrub = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const video = videoRef.current;
      if (!video) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const target = ratio * (video.duration || duration);
      jumpToTime(target, target < PREP_START_SEC || target > PREP_END_SEC);
    },
    [duration, jumpToTime]
  );

  const handleFullscreen = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  }, []);

  return (
    <section id="preparation" ref={sectionRef} className="kj-section kj-section--ivory">
      <div className="kj-section__inner" ref={ref}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 className="kj-heading-section kj-fade-in" style={{ display: 'inline-block' }}>
            {preparation.heading}
          </h2>
          {preparation.note && (
            <p
              className="kj-text-body-center kj-fade-in kj-fade-in-delay-1"
              style={{
                marginTop: '24px',
                fontSize: '0.9rem',
                fontStyle: 'italic',
                color: 'var(--kj-terracotta)',
              }}
            >
              {preparation.note}
            </p>
          )}
        </div>

        <div className="kj-prep-layout">
          {/* Interactive Preparation Demo Video Theater */}
          <div className="kj-prep-theater kj-fade-in">
            <div className="kj-prep-theater__screen">
              <video
                ref={videoRef}
                className="kj-prep-theater__video"
                src="./videos/kamadhenu-junnu-demo.mp4"
                poster="./videos/kamadhenu-junnu-poster.jpg"
                muted
                loop
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  if (dur && Number.isFinite(dur)) setDuration(dur);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />

              <div className="kj-prep-theater__stage-pill">
                <Sparkles size={12} />
                <span>{stageLabel}</span>
              </div>

              {!isPlaying && (
                <button
                  type="button"
                  className="kjv-video-center-play"
                  onClick={handleTogglePlay}
                  aria-label="Play preparation demo video"
                >
                  <Play size={18} fill="currentColor" />
                  <span>Watch Preparation Demo</span>
                </button>
              )}
            </div>

            <div className="kj-prep-theater__footer">
              <div
                className="kjv-controls-bar__scrub-wrap"
                onClick={handleScrub}
                role="slider"
                aria-label="Seek preparation demo video"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                tabIndex={0}
              >
                <div ref={scrubFillRef} className="kjv-controls-bar__scrub-fill" />
              </div>

              <div className="kjv-controls-bar__row">
                <div className="kjv-controls-bar__left">
                  <button
                    type="button"
                    className="kjv-icon-btn"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause preparation demo' : 'Play preparation demo'}
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    className="kjv-icon-btn"
                    onClick={() => jumpToTime(PREP_START_SEC, false)}
                    aria-label="Replay preparation demo from packet open"
                  >
                    <RotateCcw size={13} />
                    <span>Packet Open</span>
                  </button>
                  <span ref={timeLabelRef} className="kjv-time-readout">
                    0:05 / {formatSec(duration)}
                  </span>
                </div>

                <button
                  type="button"
                  className="kjv-icon-btn"
                  onClick={handleFullscreen}
                  aria-label="Open preparation video fullscreen"
                >
                  <Maximize2 size={13} />
                  <span>Fullscreen</span>
                </button>
              </div>

              <div className="kj-prep-theater__tabs" role="tablist" aria-label="Preparation video steps">
                {PREP_TABS.map((tab) => {
                  const isTabActive =
                    (tab.id === 'packet-open' && activeStepNum === 1 && prepLoopMode) ||
                    (tab.id === 'pour-mix' && (activeStepNum === 2 || activeStepNum === 3) && prepLoopMode) ||
                    (tab.id === 'steam-set' && activeStepNum === 4 && prepLoopMode) ||
                    (tab.id === 'slice-serve' && activeStepNum === 5 && prepLoopMode) ||
                    (tab.fullStory && !prepLoopMode);

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      className={`kjv-chapter-pill ${isTabActive ? 'is-active' : ''}`}
                      onClick={() => jumpToTime(tab.timeSec, Boolean(tab.fullStory))}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Clickable Preparation Steps Synced With Video */}
          <div className="kj-prep-steps" style={{ margin: 0, maxWidth: '100%' }}>
            {preparation.steps.map((step) => {
              const isActive = step.number === activeStepNum;
              const targetSec = STEP_TIME_MAP[step.number] ?? PREP_START_SEC;
              return (
                <div
                  key={step.number}
                  role="button"
                  tabIndex={0}
                  onClick={() => jumpToTime(targetSec, false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      jumpToTime(targetSec, false);
                    }
                  }}
                  className={`kj-prep-step kj-prep-step--interactive kj-fade-in kj-fade-in-delay-${Math.min(
                    step.number,
                    4
                  )} ${isActive ? 'is-active' : ''}`}
                >
                  <div className="kj-prep-step__number">{step.number}</div>
                  <div>
                    <h3 className="kj-prep-step__title">{step.title}</h3>
                    <p className="kj-prep-step__instruction">{step.instruction}</p>
                    <span className="kj-prep-step__watch">
                      <Play size={11} fill="currentColor" />
                      <span>Watch in demo ({formatSec(targetSec)})</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PreparationGuide;
