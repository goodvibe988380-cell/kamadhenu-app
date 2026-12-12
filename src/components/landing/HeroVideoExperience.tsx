import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import {
  DEMO_VIDEO_DURATION_SEC,
  FINALE_CTAS,
  SCENE_STAGES,
} from '@/components/three/SceneContent';
import '@/components/three/interactive-junnu.css';
import './video-experience.css';

interface HeroVideoExperienceProps {
  onOrderClick: () => void;
  onDiscoverClick: () => void;
  onPrepClick: () => void;
  isAuthenticated?: boolean;
}

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

const HeroVideoExperience: React.FC<HeroVideoExperienceProps> = ({
  onOrderClick,
  onDiscoverClick,
  onPrepClick,
  isAuthenticated = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);
  const activeIdxRef = useRef<number>(0);
  const userPausedRef = useRef<boolean>(false);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !reducedMotion);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [duration, setDuration] = useState<number>(DEMO_VIDEO_DURATION_SEC);

  const syncFromTime = useCallback((t: number, dur: number) => {
    const safeDur = dur > 0 ? dur : DEMO_VIDEO_DURATION_SEC;
    const pct = Math.max(0, Math.min(100, (t / safeDur) * 100));
    if (scrubFillRef.current) {
      scrubFillRef.current.style.width = `${pct.toFixed(2)}%`;
    }
    if (timeLabelRef.current) {
      timeLabelRef.current.textContent = `${formatSec(t)} / ${formatSec(safeDur)}`;
    }

    const p = t / safeDur;
    let nextIdx = 0;
    for (let i = 0; i < SCENE_STAGES.length; i++) {
      if (p >= SCENE_STAGES[i].start - 0.004) {
        nextIdx = i;
      }
    }
    if (nextIdx !== activeIdxRef.current) {
      activeIdxRef.current = nextIdx;
      setActiveStageIdx(nextIdx);
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleMq);
    return () => mq.removeEventListener('change', handleMq);
  }, []);

  // Ensure smooth autoplay on entry unless user explicitly enabled reduced-motion
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reducedMotion) {
      video.pause();
      const id = window.requestAnimationFrame(() => setIsPlaying(false));
      return () => window.cancelAnimationFrame(id);
    }

    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [reducedMotion]);

  // Pause Hero video offscreen and auto-resume when entering/returning to top
  useEffect(() => {
    const el = sectionRef.current;
    const video = videoRef.current;
    if (!el || !video || reducedMotion) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        if (visible && !userPausedRef.current) {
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
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  // Smooth rAF HUD progress sync while video is playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video) {
        syncFromTime(video.currentTime, video.duration || duration);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, duration, syncFromTime]);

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

  const handleJumpToTime = useCallback(
    (sec: number) => {
      const video = videoRef.current;
      if (!video) return;
      userPausedRef.current = false;
      const target = Math.max(0, Math.min(video.duration || DEMO_VIDEO_DURATION_SEC, sec));
      video.currentTime = target;
      syncFromTime(target, video.duration || duration);
      if (video.paused) {
        video.muted = true;
        video
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
    },
    [duration, syncFromTime]
  );

  const handleReplay = useCallback(() => {
    handleJumpToTime(0);
  }, [handleJumpToTime]);

  const handleScrubClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const video = videoRef.current;
      if (!video) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const target = ratio * (video.duration || duration);
      handleJumpToTime(target);
    },
    [duration, handleJumpToTime]
  );

  const activeStage = SCENE_STAGES[activeStageIdx] ?? SCENE_STAGES[0];
  const isFamilyLightText = activeStage.id === 'scene-07-family';
  const isFinale = activeStageIdx === SCENE_STAGES.length - 1;

  return (
    <section
      id="home"
      ref={sectionRef}
      className="kjv-hero"
      aria-label="Kamadhenu Junnu From Packet to Plate 3D Video Showcase"
    >
      <div className="kjv-hero__stage">
        {/* Autoplay 3D Commercial & Preparation Video */}
        <div className="kjv-hero__media">
          <video
            ref={videoRef}
            className="kjv-hero__video"
            src="./videos/kamadhenu-junnu-demo.mp4"
            poster="./videos/kamadhenu-junnu-poster.jpg"
            autoPlay={!reducedMotion}
            muted
            loop
            playsInline
            preload="auto"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (dur && Number.isFinite(dur)) {
                setDuration(dur);
              }
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={(e) => {
              syncFromTime(e.currentTarget.currentTime, e.currentTarget.duration || duration);
            }}
          />

          <button
            type="button"
            className="kjv-mobile-play-badge"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? 'Playing' : 'Play'}</span>
          </button>

          {!isPlaying && (
            <button
              type="button"
              className="kjv-video-center-play"
              onClick={handleTogglePlay}
              aria-label="Play Kamadhenu Junnu preparation video"
            >
              <Play size={18} fill="currentColor" />
              <span>Play 3D Demo Video</span>
            </button>
          )}
        </div>

        {/* Desktop Editorial Gradient Scrim */}
        <div className={`kjv-hero__scrim ${isFamilyLightText ? 'is-warm-dark' : ''}`} />

        {/* Synchronized Story Copy Overlay */}
        <div className={`kjv-hero__hud ${isFamilyLightText ? 'is-light-text' : ''}`}>
          <div className="kjv-hero__card">
            <div className="kjv-hero__eyebrow">
              <Sparkles size={13} />
              <span>{activeStage.eyebrow}</span>
            </div>

            <h1 className="kjv-hero__headline">
              {activeStage.headline.split('\n').map((line, i) => (
                <React.Fragment key={line}>
                  {line}
                  {i === 0 && activeStage.headline.includes('\n') ? <br /> : null}
                </React.Fragment>
              ))}
            </h1>

            <p className="kjv-hero__desc">{activeStage.description}</p>

            <div className="kjv-hero__actions">
              {isFinale ? (
                <>
                  <button type="button" className="kj3d-btn-primary-green" onClick={onOrderClick}>
                    <span>{isAuthenticated ? FINALE_CTAS.primaryAuthenticated : FINALE_CTAS.primary}</span>
                    <ArrowRight size={16} />
                  </button>
                  <button type="button" className="kj3d-btn-outline-ivory" onClick={onDiscoverClick}>
                    <span>{FINALE_CTAS.secondary}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="kj3d-btn-gold"
                    onClick={() => handleJumpToTime(5.2)}
                  >
                    <Play size={14} fill="currentColor" />
                    <span>Watch Packet Open</span>
                  </button>
                  <button type="button" className="kj3d-btn-outline-ivory" onClick={onPrepClick}>
                    <span>Prep Guide</span>
                    <ChevronDown size={15} />
                  </button>
                </>
              )}
            </div>

            <div className="kjv-hero__region">
              <MapPin size={13} />
              <span>Primary Sale &amp; Service: Karnataka</span>
            </div>
          </div>
        </div>

        {/* Interactive Video Playback & Chapter Bar */}
        <div className="kjv-controls-bar" role="region" aria-label="Video playback and chapters">
          <div
            className="kjv-controls-bar__scrub-wrap"
            onClick={handleScrubClick}
            role="slider"
            aria-label="Seek video timeline"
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
                aria-label={isPlaying ? 'Pause demo video' : 'Play demo video'}
              >
                {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                className="kjv-icon-btn"
                onClick={handleReplay}
                aria-label="Replay video from beginning"
              >
                <RotateCcw size={13} />
                <span>Replay</span>
              </button>
              <span ref={timeLabelRef} className="kjv-time-readout">
                0:00 / {formatSec(duration)}
              </span>
            </div>

            <div className="kjv-chapters-scroll" role="tablist" aria-label="Jump to video chapter">
              {SCENE_STAGES.map((stage, idx) => (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeStageIdx}
                  className={`kjv-chapter-pill ${idx === activeStageIdx ? 'is-active' : ''}`}
                  onClick={() => handleJumpToTime(stage.startSec + 0.1)}
                >
                  <span>{stage.sceneNumber}</span>
                  <span>{stage.shortTitle}</span>
                </button>
              ))}
            </div>

            <div className="kjv-controls-bar__right">
              <button
                type="button"
                className="kj3d-skip-btn"
                onClick={onDiscoverClick}
              >
                Full Website ↓
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroVideoExperience;
