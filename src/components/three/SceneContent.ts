import type { SceneStage } from './types';

export const DEMO_VIDEO_DURATION_SEC = 26.0;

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
    end: 0.115,
    startSec: 0.0,
    endSec: 3.0,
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
    start: 0.115,
    end: 0.20,
    startSec: 3.0,
    endSec: 5.2,
    textAlign: 'left',
  },
  {
    id: 'scene-03-packet-open',
    sceneNumber: '03',
    shortTitle: 'Packet Open',
    eyebrow: '03 · PACKET OPEN',
    headline: 'FRESHLY UNSEALED.\nPURE COLOSTRUM MIX.',
    description:
      'Tear open the sealed Kamadhenu pouch to reveal finely crafted colostrum milk Junnu powder ready for your kitchen vessel.',
    start: 0.20,
    end: 0.315,
    startSec: 5.2,
    endSec: 8.2,
    textAlign: 'left',
  },
  {
    id: 'scene-04-ingredients',
    sceneNumber: '04',
    shortTitle: 'Pour & Blend',
    eyebrow: '04 · POWDER & MILK GOING IN',
    headline: 'PURE MILK MEETS\nTIMELESS POWDER.',
    description:
      'Smoothly pour the Junnu powder and fresh milk into the copper vessel as they unite into a silky golden blend.',
    start: 0.315,
    end: 0.50,
    startSec: 8.2,
    endSec: 13.0,
    textAlign: 'left',
  },
  {
    id: 'scene-05-cooking',
    sceneNumber: '05',
    shortTitle: 'Gentle Steam',
    eyebrow: '05 · STIR & GENTLE STEAM',
    headline: 'GENTLE WARMTH.\nDELICATE SET.',
    description:
      'Stir gently over warm embers as fragrant steam rises and the mixture sets into velvety golden custard.',
    start: 0.50,
    end: 0.662,
    startSec: 13.0,
    endSec: 17.2,
    textAlign: 'left',
  },
  {
    id: 'scene-06-serving',
    sceneNumber: '06',
    shortTitle: 'The Serving',
    eyebrow: '06 · FROM PAN TO PLATE',
    headline: 'DELICATELY PORTIONED.\nREADY TO SERVE.',
    description:
      'Rich, glossy caramel-topped slices of fresh Junnu arrive onto the serving platter, evoking generations of festive hospitality.',
    start: 0.662,
    end: 0.792,
    startSec: 17.2,
    endSec: 20.6,
    textAlign: 'left',
  },
  {
    id: 'scene-07-family',
    sceneNumber: '07',
    shortTitle: 'Taste Moment',
    eyebrow: '07 · SHARED HAPPINESS',
    headline: 'AROUND ONE TABLE,\nSHARED WITH LOVE.',
    description:
      'Warm evening diya light, gathered family bowls, and the quiet joy of savouring a beloved classic together.',
    start: 0.792,
    end: 0.908,
    startSec: 20.6,
    endSec: 23.6,
    textAlign: 'left',
  },
  {
    id: 'scene-08-finale',
    sceneNumber: '08',
    shortTitle: 'Order Now',
    eyebrow: 'KAMADHENU MILK JUNNU POWDER · KARNATAKA',
    headline: 'SOME TASTES BRING\nGENERATIONS TOGETHER.',
    description:
      'No preservatives. High in protein and calcium. Sales and service primarily across Karnataka.',
    start: 0.908,
    end: 1.0,
    startSec: 23.6,
    endSec: 26.0,
    textAlign: 'left',
  },
];

export const FINALE_CTAS = {
  primary: 'ORDER NOW',
  primaryAuthenticated: 'ORDER IN PORTAL',
  secondary: 'DISCOVER KAMADHENU',
} as const;
