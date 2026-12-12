import React, { useEffect, useMemo } from 'react';
import {
  createJunnuDessertMaps,
  createWoodCounterMaps,
  createWovenRunnerMaps,
} from './textures';
import { ServingScene } from './ServingScene';
import { FamilyExperience } from './FamilyExperience';
import type { QualityTier } from './types';

interface DeferredFinaleStageProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

const DeferredFinaleStage: React.FC<DeferredFinaleStageProps> = ({
  progress,
  quality,
  demoTimeRef,
}) => {
  const textures = useMemo(() => {
    const wood = createWoodCounterMaps();
    const dessert = createJunnuDessertMaps();
    const runner = createWovenRunnerMaps();
    return { wood, dessert, runner };
  }, []);

  useEffect(() => {
    return () => {
      textures.wood.dispose();
      textures.dessert.dispose();
      textures.runner.dispose();
    };
  }, [textures]);

  return (
    <>
      <ServingScene
        progress={progress}
        dessertTextures={textures.dessert}
        runnerTextures={textures.runner}
        woodTextures={textures.wood}
        quality={quality}
        demoTimeRef={demoTimeRef}
      />
      <FamilyExperience
        progress={progress}
        woodTextures={textures.wood}
        runnerTextures={textures.runner}
        dessertTextures={textures.dessert}
        quality={quality}
        demoTimeRef={demoTimeRef}
      />
    </>
  );
};

export default DeferredFinaleStage;
