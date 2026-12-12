import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Sparkles, MapPin } from 'lucide-react';
import { createBalancedStudioEnv, createPouchTextures } from './textures';
import { FINALE_CTAS, SCENE_STAGES } from './SceneContent';
import { ScrollAnimationController } from './ScrollAnimationController';
import { JunnuProductModel } from './JunnuProductModel';
import { LoadingScreen, WebGLFallbackExperience } from './LoadingScreen';
import { ScrollProgressIndicator } from './ScrollProgressIndicator';
import type { Interactive3DExperienceProps, QualityTier } from './types';
import './interactive-junnu.css';

gsap.registerPlugin(ScrollTrigger);

const DeferredKitchenStage = lazy(() => import('./DeferredKitchenStage'));
const DeferredFinaleStage = lazy(() => import('./DeferredFinaleStage'));

function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function getDeviceQuality(): QualityTier {
  if (typeof window === 'undefined') return 'high';
  const narrow = window.innerWidth < 768;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  return narrow || lowCores ? 'mobile' : 'high';
}

interface WorldProps {
  currentProgressRef: React.MutableRefObject<number>;
  targetProgressRef: React.MutableRefObject<number>;
  inViewRef: React.MutableRefObject<boolean>;
  onRegisterInvalidate: (fn: (() => void) | null) => void;
  onStepProgress: (delta: number) => number;
  quality: QualityTier;
  stageTier: number;
  onSceneReady: () => void;
}

const KamadhenuWorld: React.FC<WorldProps> = ({
  currentProgressRef,
  targetProgressRef,
  inViewRef,
  onRegisterInvalidate,
  onStepProgress,
  quality,
  stageTier,
  onSceneReady,
}) => {
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy() || 4), [gl]);
  const idleTimerRef = useRef<number | null>(null);
  const firstFrameFiredRef = useRef(false);

  useEffect(() => {
    onRegisterInvalidate(invalidate);
    return () => {
      onRegisterInvalidate(null);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [invalidate, onRegisterInvalidate]);

  const pouchTextures = useMemo(
    () =>
      createPouchTextures(maxAniso, () => {
        invalidate();
        onSceneReady();
      }),
    [maxAniso, invalidate, onSceneReady]
  );

  useEffect(() => {
    return () => {
      pouchTextures.dispose();
    };
  }, [pouchTextures]);

  // Demand-based animation wakeup: renders smoothly while scrolling or when dynamic particle/fluid scenes are active
  useFrame(() => {
    if (!firstFrameFiredRef.current) {
      firstFrameFiredRef.current = true;
      onSceneReady();
    }

    if (!inViewRef.current) return;

    const p = currentProgressRef.current;
    const diff = Math.abs(targetProgressRef.current - p);
    const isDynamicScene = (p > 0.205 && p < 0.68) || (p > 0.785 && p < 0.91);

    if (diff > 0.00025) {
      invalidate();
    } else if (isDynamicScene && idleTimerRef.current === null) {
      const intervalMs = quality === 'mobile' ? 50 : 32;
      idleTimerRef.current = window.setTimeout(() => {
        idleTimerRef.current = null;
        if (inViewRef.current) {
          invalidate();
        }
      }, intervalMs);
    }
  });

  return (
    <>
      <ScrollAnimationController onStepProgress={onStepProgress} quality={quality} />
      <JunnuProductModel progress={currentProgressRef} textures={pouchTextures} quality={quality} />

      {stageTier >= 1 && (
        <Suspense fallback={null}>
          <DeferredKitchenStage progress={currentProgressRef} quality={quality} />
        </Suspense>
      )}

      {stageTier >= 2 && (
        <Suspense fallback={null}>
          <DeferredFinaleStage progress={currentProgressRef} quality={quality} />
        </Suspense>
      )}
    </>
  );
};

const Interactive3DExperience: React.FC<Interactive3DExperienceProps> = ({
  onOrderClick,
  onDiscoverClick,
  isAuthenticated = false,
}) => {
  const containerRef = useRef<HTMLElement>(null);
  const targetProgressRef = useRef<number>(0);
  const currentProgressRef = useRef<number>(0);
  const invalidateRef = useRef<(() => void) | null>(null);
  const inViewRef = useRef<boolean>(true);
  const railTrackFillRef = useRef<HTMLDivElement | null>(null);
  const activeStageIdxRef = useRef<number>(0);
  const envTexRef = useRef<THREE.Texture | null>(null);
  const stageTierRef = useRef<number>(0);

  const handleRegisterInvalidate = useCallback((fn: (() => void) | null) => {
    invalidateRef.current = fn;
  }, []);

  const handleStepProgress = useCallback((delta: number) => {
    const target = targetProgressRef.current;
    const cur = currentProgressRef.current;
    const diff = Math.abs(target - cur);
    const nextP =
      diff < 0.00025
        ? target
        : THREE.MathUtils.damp(cur, target, 28, Math.min(0.05, delta));
    currentProgressRef.current = nextP;
    return nextP;
  }, []);

  const [webglSupported] = useState<boolean>(() => checkWebGLSupport());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [quality, setQuality] = useState<QualityTier>(() => getDeviceQuality());
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [stageTier, setStageTier] = useState<number>(0);

  const promoteStageTier = useCallback((tier: number) => {
    if (stageTierRef.current < tier) {
      stageTierRef.current = tier;
      setStageTier(tier);
    }
  }, []);

  // Dynamically promote deferred 3D scenes right after hero becomes interactive without delaying initial load
  useEffect(() => {
    if (!sceneReady || !webglSupported || reducedMotion) return;
    const t1 = window.setTimeout(() => promoteStageTier(1), 160);
    const t2 = window.setTimeout(() => promoteStageTier(2), 360);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [sceneReady, webglSupported, reducedMotion, promoteStageTier]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleMq);

    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setQuality(getDeviceQuality());
        ScrollTrigger.refresh();
        invalidateRef.current?.();
      }, 160);
    };
    window.addEventListener('resize', handleResize);

    // Pause WebGL invalidation whenever visitor scrolls down into lower editorial sections
    const io =
      containerRef.current && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = Boolean(entries[0]?.isIntersecting);
              inViewRef.current = visible;
              if (visible) invalidateRef.current?.();
            },
            { rootMargin: '120px 0px' }
          )
        : null;
    if (io && containerRef.current) {
      io.observe(containerRef.current);
    }

    return () => {
      mq.removeEventListener('change', handleMq);
      window.removeEventListener('resize', handleResize);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      io?.disconnect();
      envTexRef.current?.dispose();
      envTexRef.current = null;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setSceneReady(true), 1400);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  // ScrollTrigger mapped to .kj3d-experience with zero per-frame React state churn
  useEffect(() => {
    if (!webglSupported || reducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          targetProgressRef.current = p;

          if (p > 0.03) promoteStageTier(1);
          if (p > 0.40) promoteStageTier(2);

          invalidateRef.current?.();

          if (railTrackFillRef.current) {
            railTrackFillRef.current.style.height = `${Math.round(p * 100)}%`;
          }

          let nextIdx = 0;
          for (let i = 0; i < SCENE_STAGES.length; i++) {
            if (p >= SCENE_STAGES[i].start - 0.015) {
              nextIdx = i;
            }
          }
          if (nextIdx !== activeStageIdxRef.current) {
            activeStageIdxRef.current = nextIdx;
            setActiveStageIdx(nextIdx);
          }
        },
      });
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [webglSupported, reducedMotion, promoteStageTier]);

  const handleSelectStage = useCallback((stageIndex: number) => {
    const el = containerRef.current;
    const stage = SCENE_STAGES[stageIndex];
    if (!el || !stage) return;

    const rect = el.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);

    const targetRatio =
      stageIndex === 0
        ? 0
        : stageIndex === SCENE_STAGES.length - 1
          ? 0.96
          : (stage.start + stage.end) * 0.5;

    window.scrollTo({
      top: docTop + scrollable * targetRatio,
      behavior: 'smooth',
    });
  }, []);

  const handleSkipToContent = useCallback(() => {
    onDiscoverClick();
  }, [onDiscoverClick]);

  if (!webglSupported || reducedMotion) {
    return (
      <WebGLFallbackExperience
        onOrderClick={onOrderClick}
        onDiscoverClick={onDiscoverClick}
        isAuthenticated={isAuthenticated}
        reason={!webglSupported ? 'no-webgl' : 'reduced-motion'}
      />
    );
  }

  const activeStage = SCENE_STAGES[activeStageIdx] ?? SCENE_STAGES[0];
  const isFinale = activeStageIdx === SCENE_STAGES.length - 1;
  const isIntro = activeStageIdx === 0;

  return (
    <section
      id="home"
      ref={containerRef}
      className="kj3d-experience"
      aria-label="Kamadhenu Junnu From Packet to Plate Interactive 3D Experience"
    >
      <div className="kj3d-sticky-viewport">
        <LoadingScreen visible={!sceneReady} progress={sceneReady ? 100 : 75} />

        {/* Real-time Demand-Rendered Three.js WebGL Stage */}
        <div className="kj3d-canvas-wrap" aria-hidden="true">
          <Canvas
            frameloop="demand"
            shadows
            dpr={quality === 'mobile' ? [1, 1.25] : [1, 1.45]}
            camera={{
              position: quality === 'mobile' ? [0, 0.62, 5.75] : [0.06, 0.24, 4.65],
              fov: quality === 'mobile' ? 41 : 36,
              near: 0.1,
              far: 40,
            }}
            gl={{
              antialias: quality !== 'mobile',
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.82,
            }}
            onCreated={({ gl, scene }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              const envTex = createBalancedStudioEnv(gl);
              envTexRef.current = envTex;
              scene.environment = envTex;
              setSceneReady(true);
            }}
          >
            <Suspense fallback={null}>
              <KamadhenuWorld
                currentProgressRef={currentProgressRef}
                targetProgressRef={targetProgressRef}
                inViewRef={inViewRef}
                onRegisterInvalidate={handleRegisterInvalidate}
                onStepProgress={handleStepProgress}
                quality={quality}
                stageTier={stageTier}
                onSceneReady={handleSceneReady}
              />
            </Suspense>
          </Canvas>
        </div>

        {/* Editorial Gradient Readability Scrim */}
        <div className={`kj3d-scrim ${activeStage.id === 'scene-07-family' ? 'is-warm-dark' : ''}`} />

        {/* Synchronized Story Copy Overlay */}
        <div className={`kj3d-story-hud ${activeStage.id === 'scene-07-family' ? 'is-light-text' : ''}`}>
          <div className="kj3d-story-card" key={activeStage.id}>
            <div className="kj3d-eyebrow">
              <Sparkles size={13} />
              <span>{activeStage.eyebrow}</span>
            </div>

            <h1 className="kj3d-headline">
              {activeStage.headline.split('\n').map((line, i) => (
                <React.Fragment key={line}>
                  {line}
                  {i === 0 && activeStage.headline.includes('\n') ? <br /> : null}
                </React.Fragment>
              ))}
            </h1>

            <p className="kj3d-description">{activeStage.description}</p>

            {isIntro && (
              <div className="kj3d-hero-actions">
                <button
                  type="button"
                  className="kj3d-btn-gold"
                  onClick={() => handleSelectStage(1)}
                >
                  <span>Begin Kitchen Journey</span>
                  <ArrowRight size={15} />
                </button>
                <div className="kj3d-region-tag">
                  <MapPin size={13} />
                  <span>Primary Sale &amp; Service: Karnataka</span>
                </div>
              </div>
            )}

            {isFinale && (
              <div className="kj3d-finale-actions">
                <button
                  type="button"
                  className="kj3d-btn-primary-green"
                  onClick={onOrderClick}
                >
                  <span>{isAuthenticated ? FINALE_CTAS.primaryAuthenticated : FINALE_CTAS.primary}</span>
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="kj3d-btn-outline-ivory"
                  onClick={onDiscoverClick}
                >
                  <span>{FINALE_CTAS.secondary}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Interactive Chapter Rail & Progress HUD */}
        <ScrollProgressIndicator
          stages={SCENE_STAGES}
          activeIndex={activeStageIdx}
          trackFillRef={railTrackFillRef}
          onSelectStage={handleSelectStage}
          onSkipToContent={handleSkipToContent}
        />
      </div>
    </section>
  );
};

export default Interactive3DExperience;
