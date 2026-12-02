import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';
import { FINALE_CTAS } from './SceneContent';

interface LoadingScreenProps {
  visible: boolean;
  progress?: number;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ visible, progress = 100 }) => {
  return (
    <div
      className={`kj3d-loader ${visible ? 'is-visible' : 'is-hidden'}`}
      aria-hidden={!visible}
      role="status"
      aria-label="Loading interactive 3D Kamadhenu experience"
    >
      <div className="kj3d-loader__inner">
        <div className="kj3d-loader__crest">
          <Sparkles size={22} className="kj3d-loader__icon" />
        </div>
        <div className="kj3d-loader__brand">KAMADHENU JUNNU</div>
        <div className="kj3d-loader__subtitle">From Packet to Plate · Preparing Interactive 3D Stage</div>
        <div className="kj3d-loader__bar-track">
          <div
            className="kj3d-loader__bar-fill"
            style={{ width: `${Math.max(18, Math.min(100, progress))}%` }}
          />
        </div>
      </div>
    </div>
  );
};

interface WebGLFallbackProps {
  onOrderClick: () => void;
  onDiscoverClick: () => void;
  isAuthenticated?: boolean;
  reason?: 'no-webgl' | 'reduced-motion';
}

export const WebGLFallbackExperience: React.FC<WebGLFallbackProps> = ({
  onOrderClick,
  onDiscoverClick,
  isAuthenticated = false,
  reason = 'no-webgl',
}) => {
  return (
    <section className="kj3d-fallback" aria-label="Kamadhenu Junnu From Packet to Plate">
      <div className="kj3d-fallback__bg" />
      <div className="kj3d-fallback__inner">
        <div className="kj3d-fallback__copy">
          <div className="kj3d-fallback__eyebrow">
            <Sparkles size={14} />
            <span>KAMADHENU JUNNU · FROM PACKET TO PLATE</span>
          </div>
          <h1 className="kj3d-fallback__title">
            A TASTE OF TRADITION.
            <br />A MOMENT OF HAPPINESS.
          </h1>
          <p className="kj3d-fallback__desc">
            Discover Kamadhenu Milk Junnu Powder — authentic colostrum milk dessert crafted with
            traditional dairy heritage. From packet preparation to a warm family table, some tastes
            bring generations together.
          </p>

          <div className="kj3d-fallback__meta">
            <span>
              <ShieldCheck size={15} /> No Preservatives · High in Protein &amp; Calcium
            </span>
            <span>
              <MapPin size={15} /> Primary Sale &amp; Service in Karnataka
            </span>
          </div>

          <div className="kj3d-fallback__actions">
            <button type="button" className="kj-btn-primary" onClick={onOrderClick}>
              <span>{isAuthenticated ? FINALE_CTAS.primaryAuthenticated : FINALE_CTAS.primary}</span>
              <ArrowRight size={16} />
            </button>
            <button type="button" className="kj-btn-secondary" onClick={onDiscoverClick}>
              <span>{FINALE_CTAS.secondary}</span>
            </button>
          </div>

          {reason === 'reduced-motion' && (
            <p className="kj3d-fallback__notice">
              Reduced motion mode is active on your device. Scroll below to explore our complete
              story and product guide.
            </p>
          )}
        </div>

        <div className="kj3d-fallback__visuals">
          <div className="kj3d-fallback__card kj3d-fallback__card--packet">
            <img
              src="./product-image.png"
              alt="Kamadhenu Milk Junnu Powder Pack"
              loading="eager"
            />
          </div>
          <div className="kj3d-fallback__card kj3d-fallback__card--dish">
            <img
              src="./landing/food/traditional-junnu.jpg"
              alt="Traditional Junnu Dessert"
              loading="eager"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
