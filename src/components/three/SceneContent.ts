import type { SceneStage } from './types';

export const SCENE_STAGES: SceneStage[] = [
  {
    id: 'scene-01-reveal',
    sceneNumber: '01',
    shortTitle: 'The Packet',
    eyebrow: 'KAMADHENU JUNNU · FROM PACKET TO PLATE',
    headline: 'A TASTE OF TRADITION.\nA MOMENT OF HAPPINESS.',
    description:
      'Authentic South Indian colostrum milk Junnu powder — rooted in Indian dairy heritage and cherished across Karnataka homes.',
    start: 0.0,
    end: 0.14,
    textAlign: 'left',
  },
  {
    id: 'scene-02-kitchen',
    sceneNumber: '02',
    shortTitle: 'The Kitchen',
    eyebrow: '02 · INTO THE KITCHEN',
    headline: 'WHERE HOMEMADE\nMAGIC BEGINS.',
    description:
      'Step into a warm traditional kitchen where culinary craft transforms simple, honest ingredients into a celebratory dessert.',
    start: 0.14,
    end: 0.28,
    textAlign: 'left',
  },
  {
    id: 'scene-03-ingredients',
    sceneNumber: '03',
    shortTitle: 'Pour & Blend',
    eyebrow: '03 · INGREDIENT ADDITION',
    headline: 'PURE MILK MEETS\nTIMELESS POWDER.',
    description:
      'Finely prepared colostrum milk powder and fresh milk unite smoothly in the vessel, ready for gentle cooking.',
    start: 0.28,
    end: 0.46,
    textAlign: 'left',
  },
  {
    id: 'scene-04-cooking',
    sceneNumber: '04',
    shortTitle: 'Gentle Steam',
    eyebrow: '04 · COOKING TRANSFORMATION',
    headline: 'GENTLE WARMTH.\nDELICATE SET.',
    description:
      'Soft aromatic steam rises as the mixture gently sets into that unmistakable velvety custard texture.',
    start: 0.46,
    end: 0.63,
    textAlign: 'left',
  },
  {
    id: 'scene-05-serving',
    sceneNumber: '05',
    shortTitle: 'The Serving',
    eyebrow: '05 · FROM PAN TO PLATE',
    headline: 'DELICATELY PORTIONED.\nREADY TO SERVE.',
    description:
      'Rich, naturally glossy slices of fresh Junnu arrive onto the serving platter, evoking generations of festive hospitality.',
    start: 0.63,
    end: 0.77,
    textAlign: 'left',
  },
  {
    id: 'scene-06-family',
    sceneNumber: '06',
    shortTitle: 'The Taste Moment',
    eyebrow: '06 · SHARED HAPPINESS',
    headline: 'AROUND ONE TABLE,\nSHARED WITH LOVE.',
    description:
      'Warm evening light, gathered family bowls, and the quiet joy of savouring a beloved classic together.',
    start: 0.77,
    end: 0.90,
    textAlign: 'left',
  },
  {
    id: 'scene-07-finale',
    sceneNumber: '07',
    shortTitle: 'Order Kamadhenu',
    eyebrow: 'KAMADHENU MILK JUNNU POWDER · KARNATAKA',
    headline: 'SOME TASTES BRING\nGENERATIONS TOGETHER.',
    description:
      'No preservatives. High in protein and calcium. Sales and service primarily across Karnataka.',
    start: 0.90,
    end: 1.0,
    textAlign: 'left',
  },
];

export const FINALE_CTAS = {
  primary: 'ORDER NOW',
  primaryAuthenticated: 'ORDER IN PORTAL',
  secondary: 'DISCOVER KAMADHENU',
} as const;
