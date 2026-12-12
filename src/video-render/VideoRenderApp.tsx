import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createBalancedStudioEnv, createPouchTextures } from '@/components/three/textures';
import { ScrollAnimationController } from '@/components/three/ScrollAnimationController';
import { JunnuProductModel } from '@/components/three/JunnuProductModel';
import DeferredKitchenStage from '@/components/three/DeferredKitchenStage';
import DeferredFinaleStage from '@/components/three/DeferredFinaleStage';
import { DEMO_VIDEO_DURATION_SEC } from '@/components/three/SceneContent';

declare global {
  interface Window {
    __renderReady?: boolean;
    __renderFrameAt?: (tSec: number, durationSec?: number) => void;
    __getCanvas?: () => HTMLCanvasElement | null;
  }
}

interface RenderWorldProps {
  progressRef: React.MutableRefObject<number>;
  demoTimeRef: React.MutableRefObject<number>;
  onArtworkReady: () => void;
}

const RenderWorld: React.FC<RenderWorldProps> = ({
  progressRef,
  demoTimeRef,
  onArtworkReady,
}) => {
  const { gl, advance } = useThree();
  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy() || 4), [gl]);

  const pouchTextures = useMemo(
    () => createPouchTextures(maxAniso, onArtworkReady),
    [maxAniso, onArtworkReady]
  );

  useEffect(() => {
    return () => {
      pouchTextures.dispose();
    };
  }, [pouchTextures]);

  const handleStepProgress = useCallback(() => {
    return progressRef.current;
  }, [progressRef]);

  useEffect(() => {
    window.__renderFrameAt = (tSec: number, durationSec = DEMO_VIDEO_DURATION_SEC) => {
      demoTimeRef.current = tSec;
      progressRef.current = Math.max(0, Math.min(1, tSec / durationSec));
      advance(tSec * 1000, true);
    };
    window.__getCanvas = () => gl.domElement;
    return () => {
      delete window.__renderFrameAt;
      delete window.__getCanvas;
    };
  }, [advance, demoTimeRef, gl, progressRef]);

  return (
    <>
      <ScrollAnimationController onStepProgress={handleStepProgress} quality="high" />
      <JunnuProductModel
        progress={progressRef}
        textures={pouchTextures}
        quality="high"
        demoTimeRef={demoTimeRef}
      />
      <DeferredKitchenStage progress={progressRef} quality="high" demoTimeRef={demoTimeRef} />
      <DeferredFinaleStage progress={progressRef} quality="high" demoTimeRef={demoTimeRef} />
    </>
  );
};

export const VideoRenderApp: React.FC = () => {
  const progressRef = useRef<number>(0);
  const demoTimeRef = useRef<number>(0);
  const [canvasCreated, setCanvasCreated] = useState(false);
  const [artworkReady, setArtworkReady] = useState(false);

  const handleArtworkReady = useCallback(() => {
    setArtworkReady(true);
  }, []);

  useEffect(() => {
    if (canvasCreated && artworkReady && window.__renderFrameAt) {
      // Warm up shader compilation across all scenes
      window.__renderFrameAt(0, DEMO_VIDEO_DURATION_SEC);
      window.__renderReady = true;
    }
  }, [canvasCreated, artworkReady]);

  return (
    <div style={{ width: '1280px', height: '720px', overflow: 'hidden', background: '#e6dbc6' }}>
      <Canvas
        frameloop="never"
        shadows
        dpr={1}
        camera={{
          position: [-0.08, 0.24, 4.65],
          fov: 36,
          near: 0.1,
          far: 40,
        }}
        gl={{
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.84,
        }}
        onCreated={({ gl, scene }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const envTex = createBalancedStudioEnv(gl);
          scene.environment = envTex;
          setCanvasCreated(true);
        }}
      >
        <RenderWorld
          progressRef={progressRef}
          demoTimeRef={demoTimeRef}
          onArtworkReady={handleArtworkReady}
        />
      </Canvas>
    </div>
  );
};

export default VideoRenderApp;
