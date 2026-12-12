import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useScrollReveal } from './useScrollReveal';
import './video-experience.css';

const PREP_VIDEO_DURATION_SEC = 55.0;
const DEFAULT_VOLUME = 0.85;

interface PreparationStep {
  number: number;
  timeSec: number;
  title: string;
  instruction: string;
}

const PREPARATION_STEPS: readonly PreparationStep[] = [
  {
    number: 1,
    timeSec: 0.0,
    title: 'Gather Ingredients',
    instruction:
      'Kamadhenu Milk Junnu powder packet, fresh milk, natural jaggery & fresh cardamom.',
  },
  {
    number: 2,
    timeSec: 4.2,
    title: 'Break Jaggery',
    instruction: 'Break natural jaggery into small pieces.',
  },
  {
    number: 3,
    timeSec: 7.8,
    title: 'Dissolve, Filter & Cool',
    instruction:
      'Dissolve jaggery in warm water, filter impurities, and allow to cool.',
  },
  {
    number: 4,
    timeSec: 15.0,
    title: 'Pour Fresh Milk',
    instruction: 'Pour fresh milk into a clean cooking vessel.',
  },
  {
    number: 5,
    timeSec: 18.8,
    title: 'Add Kamadhenu Powder',
    instruction:
      'Gradually add Kamadhenu Junnu powder per actual product instructions and mix thoroughly without lumps.',
  },
  {
    number: 6,
    timeSec: 23.0,
    title: 'Add Jaggery Syrup',
    instruction: 'Add the filtered, cooled jaggery syrup and mix evenly.',
  },
  {
    number: 7,
    timeSec: 26.8,
    title: 'Crush & Add Cardamom',
    instruction: 'Crush fresh cardamom pods and add cardamom powder.',
  },
  {
    number: 8,
    timeSec: 30.6,
    title: 'Mix Smooth & Uniform',
    instruction:
      'Mix everything until the preparation becomes smooth and uniform.',
  },
  {
    number: 9,
    timeSec: 34.4,
    title: 'Pour Into Bowls',
    instruction: 'Pour the mixture into suitable heat-safe bowls.',
  },
  {
    number: 10,
    timeSec: 38.2,
    title: 'Steam Until Set',
    instruction:
      'Place bowls inside a steamer and steam per product instructions until properly set.',
  },
  {
    number: 11,
    timeSec: 42.4,
    title: 'Remove, Cool & Reveal',
    instruction:
      'Remove carefully, allow to cool, and reveal the finished Junnu.',
  },
  {
    number: 12,
    timeSec: 46.2,
    title: 'Soft Delicate Texture',
    instruction: 'Enjoy the soft, velvety traditional Junnu texture.',
  },
  {
    number: 13,
    timeSec: 50.2,
    title: 'Serve Kamadhenu Junnu',
    instruction:
      'Kamadhenu Milk Junnu Powder alongside the freshly prepared dessert.',
  },
];

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function getStepForTime(timeSec: number): PreparationStep {
  for (let i = PREPARATION_STEPS.length - 1; i >= 0; i--) {
    if (timeSec + 0.05 >= PREPARATION_STEPS[i].timeSec) {
      return PREPARATION_STEPS[i];
    }
  }
  return PREPARATION_STEPS[0];
}

const PreparationGuide: React.FC = () => {
  const revealRef = useScrollReveal();
  const sectionRef = useRef<HTMLElement | null>(null);
  const theaterRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrubTrackRef = useRef<HTMLDivElement | null>(null);
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);
  const stepsScrollRef = useRef<HTMLDivElement | null>(null);
  const stepItemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const userPausedRef = useRef(false);
  const isMutedRef = useRef(true);
  const volumeRef = useRef(DEFAULT_VOLUME);
  const lastNonZeroVolRef = useRef(DEFAULT_VOLUME);
  const activeStepNumRef = useRef(1);
  const lastAriaSecRef = useRef(0);
  const isDraggingScrubRef = useRef(false);
  const lastPointerScrubMsRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [duration, setDuration] = useState(PREP_VIDEO_DURATION_SEC);
  const [activeStepNum, setActiveStepNum] = useState(1);
  const [currentTimeAria, setCurrentTimeAria] = useState(0);

  const syncUiFromTime = useCallback((t: number, dur: number) => {
    const safeDur = dur > 0 ? dur : PREP_VIDEO_DURATION_SEC;
    const clamped = Math.max(0, Math.min(safeDur, t));
    const pct = (clamped / safeDur) * 100;

    if (scrubFillRef.current) {
      scrubFillRef.current.style.width = `${pct.toFixed(2)}%`;
    }
    if (timeLabelRef.current) {
      timeLabelRef.current.textContent = `${formatSec(clamped)} / ${formatSec(safeDur)}`;
    }

    const wholeSec = Math.floor(clamped);
    if (wholeSec !== lastAriaSecRef.current) {
      lastAriaSecRef.current = wholeSec;
      setCurrentTimeAria(wholeSec);
    }

    const step = getStepForTime(clamped);
    if (step.number !== activeStepNumRef.current) {
      activeStepNumRef.current = step.number;
      setActiveStepNum(step.number);
    }
  }, []);

  // Guarantee muted default on initial mount
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.defaultMuted = true;
    video.muted = true;
    video.volume = DEFAULT_VOLUME;
  }, []);

  // Track fullscreen changes so button label & layout stay synced
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl = document.fullscreenElement;
      setIsFullscreen(
        Boolean(
          fsEl &&
            (fsEl === theaterRef.current || fsEl === videoRef.current)
        )
      );
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Muted-only intersection autoplay when #preparation enters viewport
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
          // Never autoplay with sound
          if (!isMutedRef.current) return;
          video.muted = true;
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

  // Smooth scrub progress & step tracking via rAF while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video && !isDraggingScrubRef.current) {
        syncUiFromTime(video.currentTime, video.duration || duration);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, duration, syncUiFromTime]);

  // Keep active step visible inside desktop scroll container without scrolling page window
  useEffect(() => {
    const container = stepsScrollRef.current;
    const item = stepItemRefs.current[activeStepNum - 1];
    if (!container || !item) return;
    if (container.scrollHeight <= container.clientHeight + 4) return;
    if (activeStepNum === 1 && container.scrollTop === 0) return;

    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const isAbove = itemRect.top < containerRect.top + 8;
    const isBelow = itemRect.bottom > containerRect.bottom - 8;

    if (isAbove || isBelow) {
      const offsetTop =
        itemRect.top - containerRect.top + container.scrollTop;
      const targetTop =
        offsetTop - container.clientHeight / 2 + item.clientHeight / 2;
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    }
  }, [activeStepNum]);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.muted = isMutedRef.current;
      video.volume = volumeRef.current;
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
    (timeSec: number, shouldPlay = true) => {
      const video = videoRef.current;
      if (!video) return;
      const safeDur =
        video.duration && Number.isFinite(video.duration)
          ? video.duration
          : duration;
      const target = Math.max(0, Math.min(safeDur, timeSec));
      video.currentTime = target;
      syncUiFromTime(target, safeDur);

      if (shouldPlay) {
        userPausedRef.current = false;
        video.muted = isMutedRef.current;
        video.volume = volumeRef.current;
        video
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
    },
    [duration, syncUiFromTime]
  );

  const handleRestart = useCallback(() => {
    jumpToTime(0, true);
  }, [jumpToTime]);

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (isMutedRef.current) {
      const nextVol =
        volumeRef.current > 0
          ? volumeRef.current
          : lastNonZeroVolRef.current || DEFAULT_VOLUME;
      isMutedRef.current = false;
      volumeRef.current = nextVol;
      setIsMuted(false);
      setVolume(nextVol);
      if (video) {
        video.volume = nextVol;
        video.muted = false;
      }
    } else {
      isMutedRef.current = true;
      setIsMuted(true);
      if (video) {
        video.muted = true;
      }
    }
  }, []);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextVol = Math.max(0, Math.min(1, parseFloat(e.target.value)));
      if (Number.isNaN(nextVol)) return;
      if (nextVol > 0) {
        lastNonZeroVolRef.current = nextVol;
      }
      const nextMuted = nextVol === 0;
      volumeRef.current = nextVol;
      isMutedRef.current = nextMuted;
      setVolume(nextVol);
      setIsMuted(nextMuted);

      const video = videoRef.current;
      if (video) {
        video.volume = nextVol;
        video.muted = nextMuted;
      }
    },
    []
  );

  const seekFromClientX = useCallback(
    (clientX: number, shouldPlay: boolean) => {
      const track = scrubTrackRef.current;
      const video = videoRef.current;
      if (!track || !video) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))
      );
      const safeDur =
        video.duration && Number.isFinite(video.duration)
          ? video.duration
          : duration;
      const target = ratio * safeDur;
      jumpToTime(target, shouldPlay);
    },
    [duration, jumpToTime]
  );

  const handleScrubPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      isDraggingScrubRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      seekFromClientX(e.clientX, false);
    },
    [seekFromClientX]
  );

  const handleScrubPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubRef.current) return;
      seekFromClientX(e.clientX, false);
    },
    [seekFromClientX]
  );

  const handleScrubPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubRef.current) return;
      isDraggingScrubRef.current = false;
      lastPointerScrubMsRef.current = Date.now();
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      seekFromClientX(e.clientX, true);
    },
    [seekFromClientX]
  );

  const handleScrubClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (Date.now() - lastPointerScrubMsRef.current < 120) {
        return;
      }
      seekFromClientX(e.clientX, true);
    },
    [seekFromClientX]
  );

  const handleScrubKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const video = videoRef.current;
      if (!video) return;
      const safeDur =
        video.duration && Number.isFinite(video.duration)
          ? video.duration
          : duration;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        jumpToTime(video.currentTime + 5, false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        jumpToTime(video.currentTime - 5, false);
      } else if (e.key === 'Home') {
        e.preventDefault();
        jumpToTime(0, false);
      } else if (e.key === 'End') {
        e.preventDefault();
        jumpToTime(safeDur, false);
      }
    },
    [duration, jumpToTime]
  );

  const handleFullscreen = useCallback(() => {
    const theater = theaterRef.current;
    const video = videoRef.current;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (theater?.requestFullscreen) {
      theater.requestFullscreen().catch(() => {
        video?.requestFullscreen?.().catch(() => {});
      });
    } else if (video?.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    } else {
      const webkitVideo = video as
        | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
        | null;
      webkitVideo?.webkitEnterFullscreen?.();
    }
  }, []);

  const activeStep =
    PREPARATION_STEPS[activeStepNum - 1] ?? PREPARATION_STEPS[0];

  return (
    <section
      id="preparation"
      ref={sectionRef}
      className="kj-section kj-section--ivory kj-prep-section"
    >
      <div className="kj-section__inner" ref={revealRef}>
        <div className="kj-prep-header">
          <h2
            className="kj-heading-section kj-fade-in"
            style={{ display: 'inline-block' }}
          >
            How to Prepare Kamadhenu Junnu
          </h2>
          <p className="kj-text-body-center kj-fade-in kj-fade-in-delay-1 kj-prep-subtitle">
            Prepare delicious traditional Junnu at home with simple ingredients
            and easy steps.
          </p>
        </div>

        <div className="kj-prep-layout">
          {/* Sticky 16:9 Video Theater */}
          <div ref={theaterRef} className="kj-prep-theater kj-fade-in">
            <div className="kj-prep-theater__screen">
              <video
                ref={videoRef}
                className="kj-prep-theater__video"
                src="./videos/kamadhenu-junnu-demo.mp4"
                poster="./videos/kamadhenu-junnu-poster.jpg"
                muted={isMuted}
                loop
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  if (dur && Number.isFinite(dur)) {
                    setDuration(dur);
                    syncUiFromTime(e.currentTarget.currentTime, dur);
                  }
                }}
                onTimeUpdate={(e) => {
                  if (!isDraggingScrubRef.current) {
                    syncUiFromTime(
                      e.currentTarget.currentTime,
                      e.currentTarget.duration || duration
                    );
                  }
                }}
                onSeeked={(e) => {
                  syncUiFromTime(
                    e.currentTarget.currentTime,
                    e.currentTarget.duration || duration
                  );
                }}
                onVolumeChange={(e) => {
                  const v = e.currentTarget;
                  if (isMutedRef.current !== v.muted) {
                    isMutedRef.current = v.muted;
                    setIsMuted(v.muted);
                  }
                  if (Math.abs(volumeRef.current - v.volume) > 0.001) {
                    volumeRef.current = v.volume;
                    setVolume(v.volume);
                  }
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />

              <div className="kj-prep-theater__stage-pill">
                <Sparkles size={12} />
                <span>
                  Step {String(activeStep.number).padStart(2, '0')} / 13 ·{' '}
                  {activeStep.title}
                </span>
              </div>

              {!isPlaying && (
                <button
                  type="button"
                  className="kjv-video-center-play"
                  onClick={handleTogglePlay}
                  aria-label="Play preparation demo video"
                >
                  <Play size={18} fill="currentColor" />
                  <span>
                    {currentTimeAria > 0
                      ? 'Resume Preparation Video'
                      : 'Watch Preparation Video'}
                  </span>
                </button>
              )}
            </div>

            <div className="kj-prep-theater__footer">
              <div
                className="kj-prep-scrub"
                onClick={handleScrubClick}
                onPointerDown={handleScrubPointerDown}
                onPointerMove={handleScrubPointerMove}
                onPointerUp={handleScrubPointerUp}
                onPointerCancel={handleScrubPointerUp}
                onKeyDown={handleScrubKeyDown}
                role="slider"
                aria-label="Seek preparation video"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={currentTimeAria}
                aria-valuetext={`${formatSec(currentTimeAria)} of ${formatSec(duration)}`}
                tabIndex={0}
              >
                <div ref={scrubTrackRef} className="kj-prep-scrub__track">
                  <div ref={scrubFillRef} className="kj-prep-scrub__fill">
                    <span className="kj-prep-scrub__thumb" />
                  </div>
                </div>
              </div>

              <div className="kj-prep-controls">
                <div className="kj-prep-controls__group">
                  <button
                    type="button"
                    className="kjv-icon-btn"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    type="button"
                    className="kjv-icon-btn"
                    onClick={handleRestart}
                    aria-label="Restart video from 0:00"
                    title="Restart (0:00)"
                  >
                    <RotateCcw size={13} />
                    <span>Restart</span>
                  </button>

                  <span ref={timeLabelRef} className="kjv-time-readout">
                    0:00 / {formatSec(duration)}
                  </span>
                </div>

                <div className="kj-prep-controls__group">
                  <div className="kj-prep-volume">
                    <button
                      type="button"
                      className="kjv-icon-btn kj-prep-volume__btn"
                      onClick={handleToggleMute}
                      aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                      aria-pressed={!isMuted}
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX size={14} />
                      ) : (
                        <Volume2 size={14} />
                      )}
                      <span>{isMuted || volume === 0 ? 'Unmute' : 'Mute'}</span>
                    </button>
                    <input
                      type="range"
                      className="kj-prep-volume__slider"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      aria-label="Video volume"
                    />
                  </div>

                  <button
                    type="button"
                    className="kjv-icon-btn"
                    onClick={handleFullscreen}
                    aria-label={
                      isFullscreen ? 'Exit fullscreen' : 'Open video fullscreen'
                    }
                  >
                    {isFullscreen ? (
                      <Minimize2 size={13} />
                    ) : (
                      <Maximize2 size={13} />
                    )}
                    <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
                  </button>
                </div>
              </div>

              <div className="kj-prep-active-caption" aria-live="polite">
                <span className="kj-prep-active-caption__badge">
                  Step {activeStep.number}
                </span>
                <span className="kj-prep-active-caption__text">
                  <strong>{activeStep.title}:</strong> {activeStep.instruction}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Scrollable 13-Step Checklist Synced With Video */}
          <div className="kj-prep-steps-panel kj-fade-in kj-fade-in-delay-1">
            <div className="kj-prep-steps-panel__header">
              <h3 className="kj-prep-steps-panel__title">
                13-Step Preparation Guide
              </h3>
              <span className="kj-prep-steps-panel__hint">
                Click any step to watch
              </span>
            </div>

            <div
              ref={stepsScrollRef}
              className="kj-prep-steps-list"
              aria-label="13 preparation steps"
            >
              {PREPARATION_STEPS.map((step, idx) => {
                const isActive = step.number === activeStepNum;
                return (
                  <button
                    key={step.number}
                    ref={(el) => {
                      stepItemRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => jumpToTime(step.timeSec, true)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`kj-prep-step-card ${isActive ? 'is-active' : ''}`}
                  >
                    <span className="kj-prep-step-card__num">
                      {step.number}
                    </span>
                    <span className="kj-prep-step-card__body">
                      <span className="kj-prep-step-card__top">
                        <span className="kj-prep-step-card__title">
                          {step.title}
                        </span>
                        <span className="kj-prep-step-card__time">
                          <Play size={10} fill="currentColor" />
                          <span>{formatSec(step.timeSec)}</span>
                        </span>
                      </span>
                      <span className="kj-prep-step-card__desc">
                        {step.instruction}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PreparationGuide;
