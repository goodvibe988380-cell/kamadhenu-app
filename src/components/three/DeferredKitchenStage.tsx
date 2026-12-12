import React, { useEffect, useMemo } from 'react';
import {
  createHammeredCopperMaps,
  createKitchenTileMaps,
  createWoodCounterMaps,
} from './textures';
import { KitchenEnvironment } from './KitchenEnvironment';
import { CookingPan } from './CookingPan';
import { PowderParticleSystem } from './PowderParticleSystem';
import { MilkPourEffect } from './MilkPourEffect';
import { CookingSteamEffect } from './CookingSteamEffect';
import type { QualityTier } from './types';

interface DeferredKitchenStageProps {
  progress: React.MutableRefObject<number>;
  quality: QualityTier;
  demoTimeRef?: React.MutableRefObject<number>;
}

const DeferredKitchenStage: React.FC<DeferredKitchenStageProps> = ({
  progress,
  quality,
  demoTimeRef,
}) => {
  const textures = useMemo(() => {
    const wood = createWoodCounterMaps();
    const tiles = createKitchenTileMaps();
    const copper = createHammeredCopperMaps();
    return { wood, tiles, copper };
  }, []);

  useEffect(() => {
    return () => {
      textures.wood.dispose();
      textures.tiles.dispose();
      textures.copper.dispose();
    };
  }, [textures]);

  return (
    <>
      <KitchenEnvironment
        progress={progress}
        woodTextures={textures.wood}
        tileTextures={textures.tiles}
        quality={quality}
      />
      <CookingPan
        progress={progress}
        copperTextures={textures.copper}
        quality={quality}
        demoTimeRef={demoTimeRef}
      />
      <PowderParticleSystem progress={progress} quality={quality} demoTimeRef={demoTimeRef} />
      <MilkPourEffect progress={progress} quality={quality} demoTimeRef={demoTimeRef} />
      <CookingSteamEffect progress={progress} quality={quality} demoTimeRef={demoTimeRef} />
    </>
  );
};

export default DeferredKitchenStage;
