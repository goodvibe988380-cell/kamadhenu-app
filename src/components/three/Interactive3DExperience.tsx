import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Sparkles, MapPin } from 'lucide-react';
import {
  createHammeredCopperMaps,
  createJunnuDessertMaps,
  createKitchenTileMaps,
  createPouchTextures,
  createWoodCounterMaps,
  createWovenRunnerMaps,
} from './textures';
import { FINALE_CTAS, SCENE_STAGES } from './SceneContent';
import { ScrollAnimationController } from './ScrollAnimationController';
import { JunnuProductModel } from './JunnuProductModel';
import { KitchenEnvironment } from './KitchenEnvironment';
import { CookingPan } from './CookingPan';
import { PowderParticleSystem } from './PowderParticleSystem';
import { MilkPourEffect } from './MilkPourEffect';
import { CookingSteamEffect } from './CookingSteamEffect';
import { ServingScene } from './ServingScene';
import { FamilyExperience } from './FamilyExperience';
import { LoadingScreen, WebGLFallbackExperience } from './LoadingScreen';
import { ScrollProgressIndicator } from './ScrollProgressIndicator';
import type { Interactive3DExperienceProps, QualityTier } from './types';
import './interactive-junnu.css';

gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);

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
  onStepProgress: (delta: number) => number;
  quality: QualityTier;
  onSceneReady: () => void;
}

const KamadhenuWorld: React.FC<WorldProps> = ({
  currentProgressRef,
  onStepProgress,
  quality,
  onSceneReady,
}) => {
  const { gl } = useThree();
  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy() || 4), [gl]);

  const textures = useMemo(() => {
    const pouch = createPouchTextures(maxAniso, onSceneReady);
    const wood = createWoodCounterMaps();
    const tiles = createKitchenTileMaps();
    const copper = createHammeredCopperMaps();
    const dessert = createJunnuDessertMaps();
    const runner = createWovenRunnerMaps();
    return { pouch, wood, tiles, copper, dessert, runner };
  }, [maxAniso, onSceneReady]);

  useEffect(() => {
    return () => {
      textures.pouch.dispose();
      textures.wood.dispose();
      textures.tiles.dispose();
      textures.copper.dispose();
      textures.dessert.dispose();
      textures.runner.dispose();
    };
  }, [textures]);

  return (
    <>
      <ScrollAnimationController onStepProgress={onStepProgress} quality={quality} />
      <JunnuProductModel
        progress={currentProgressRef}
        textures={textures.pouch}
        quality={quality}
      />
      <KitchenEnvironment
        progress={currentProgressRef}
        woodTextures={textures.wood}
        tileTextures={textures.tiles}
        quality={quality}
      />
      <CookingPan
        progress={currentProgressRef}
        copperTextures={textures.copper}
        quality={quality}
      />
      <PowderParticleSystem progress={currentProgressRef} quality={quality} />
      <MilkPourEffect progress={currentProgressRef} quality={quality} />
      <CookingSteamEffect progress={currentProgressRef} quality={quality} />
      <ServingScene
        progress={currentProgressRef}
        dessertTextures={textures.dessert}
        runnerTextures={textures.runner}
        woodTextures={textures.wood}
        quality={quality}
      />
      <FamilyExperience
        progress={currentProgressRef}
        woodTextures={textures.wood}
        runnerTextures={textures.runner}
        dessertTextures={textures.dessert}
        quality={quality}
      />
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

  const handleStepProgress = useCallback((delta: number) => {
    const target = targetProgressRef.current;
    const cur = currentProgressRef.current;
    const diff = Math.abs(target - cur);
    const nextP =
      diff > 0.28
        ? THREE.MathUtils.damp(cur, target, 14, delta)
        : THREE.MathUtils.damp(cur, target, 8.5, delta);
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
  const [progressBar, setProgressBar] = useState<number>(0);

  // Respect dynamic reduced-motion changes and resize breakpoints
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleMq);

    const handleResize = () => {
      setQuality(getDeviceQuality());
      window.requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    window.addEventListener('resize', handleResize);

    const observer =
      containerRef.current && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => ScrollTrigger.refresh())
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      mq.removeEventListener('change', handleMq);
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, []);

  // Failsafe timer so loader never gets trapped if texture decode stalls
  useEffect(() => {
    const timer = window.setTimeout(() => setSceneReady(true), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  // Orchestrate seamless ScrollTrigger timeline mapped 0..1 across container height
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

          let nextIdx = 0;
          for (let i = 0; i < SCENE_STAGES.length; i++) {
            if (p >= SCENE_STAGES[i].start - 0.015) {
              nextIdx = i;
            }
          }
          setActiveStageIdx((prev) => (prev !== nextIdx ? nextIdx : prev));
          setProgressBar((prev) => (Math.abs(prev - p) > 0.018 ? p : prev));
        },
      });
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [webglSupported, reducedMotion]);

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

  // Graceful fallback when WebGL is disabled or Reduced Motion is preferred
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
        <LoadingScreen visible={!sceneReady} progress={sceneReady ? 100 : 72} />

        {/* Real-time Three.js WebGL Stage */}
        <div className="kj3d-canvas-wrap" aria-hidden="true">
          <Canvas
            shadows
            dpr={quality === 'mobile' ? [1, 1.75] : [1, 2]}
            camera={{ position: [0.06, 0.24, 4.65], fov: 36, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.02,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              setSceneReady(true);
            }}
          >
            <Suspense fallback={null}>
              <KamadhenuWorld
                currentProgressRef={currentProgressRef}
                onStepProgress={handleStepProgress}
                quality={quality}
                onSceneReady={handleSceneReady}
              />
            </Suspense>
          </Canvas>
        </div>

        {/* Editorial Gradient Readability Scrim */}
        <div className={`kj3d-scrim ${activeStageIdx === 5 ? 'is-warm-dark' : ''}`} />

        {/* Synchronized Story Copy Overlay */}
        <div className={`kj3d-story-hud ${activeStageIdx === 5 ? 'is-light-text' : ''}`}>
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

            {/* Scene 01 subtle regional & heritage note */}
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

            {/* Scene 07 Final Product Reveal CTAs */}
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
          progressRatio={progressBar}
          onSelectStage={handleSelectStage}
          onSkipToContent={handleSkipToContent}
        />
      </div>
    </section>
  );
};

export default Interactive3DExperience;
