import type React from 'react';

export type QualityTier = 'high' | 'mobile';

export interface SceneStage {
  id: string;
  sceneNumber: string;
  shortTitle: string;
  eyebrow: string;
  headline: string;
  description: string;
  start: number;
  end: number;
  startSec: number;
  endSec: number;
  textAlign: 'left' | 'right' | 'center';
}

export interface ScrollProgressRef {
  /** Target normalized scroll progress [0..1] written by GSAP ScrollTrigger */
  target: React.MutableRefObject<number>;
  /** Frame-damped normalized progress [0..1] read by 3D scene objects */
  current: React.MutableRefObject<number>;
}

export interface Interactive3DExperienceProps {
  onOrderClick: () => void;
  onDiscoverClick: () => void;
  isAuthenticated?: boolean;
}
