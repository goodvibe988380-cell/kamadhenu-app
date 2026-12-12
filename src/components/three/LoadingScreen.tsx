import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';
import { FINALE_CTAS } from './SceneContent';

interface LoadingScreenProps {
  visible: boolean;
  progress?: number;
}

/**
 * Non-blocking studio overlay poster: shows crisp lightweight hero packaging art and
 * subtle loading indicator while WebGL shaders compile so FCP/LCP paint instantaneously.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({ visible, progress = 100 }) => {
  return (
    <div
      className={`kj3d-loader ${visible ? 'is-visible' : 'is-hidden'}`}
      aria-hidden={!visible}
      role="status"
      aria-label="Preparing interactive 3D Kamadhenu product stage"
    >
      <div className="kj3d-loader__stage">
        <div className="kj3d-loader__ring" aria-hidden="true" />
        <img
          src="./product-image.webp"
          alt="Kamadhenu Milk Junnu Powder"
          width={680}
          height={823}
          fetchPriority="high"
          decoding="sync"
          className="kj3d-loader__poster-img"
        />
      </div>

      <div className="kj3d-loader__pill">
        <Sparkles size={13} className="kj3d-loader__icon" />
        <span>Preparing interactive 3D view…</span>
        <span className="kj3d-loader__pill-bar">
          <span
            className="kj3d-loader__pill-fill"
            style={{ width: `${Math.max(24, Math.min(100, progress))}%` }}
          />
        </span>
      </div>
    </div>
  );
};

interface HeroSuspensePosterProps {
  onDiscoverClick: () => void;
}

/**
 * Lightweight instant-paint hero placeholder sized cleanly to match the 760vh 3D stage
 * so below-the-fold images stay deferred and CLS stays 0 while chunks load.
 */
export const HeroSuspensePoster: React.FC<HeroSuspensePosterProps> = ({ onDiscoverClick }) => {
  return (
    <section
      id="home"
      className="kj3d-experience kj3d-suspense-shell"
      aria-label="Kamadhenu Junnu From Packet to Plate"
    >
      <div className="kj3d-sticky-viewport">
        <LoadingScreen visible progress={60} />
        <div className="kj3d-story-hud">
          <div className="kj3d-story-card">
            <div className="kj3d-eyebrow">
              <Sparkles size={13} />
              <span>KAMADHENU JUNNU · FROM PACKET TO PLATE</span>
            </div>
            <h1 className="kj3d-headline">
              A TASTE OF TRADITION.
              <br />
              A MOMENT OF HAPPINESS.
            </h1>
            <p className="kj3d-description">
              Authentic South Indian colostrum milk Junnu powder — rooted in Indian dairy heritage
              and cherished across Karnataka homes.
            </p>
            <div className="kj3d-hero-actions">
              <button type="button" className="kj3d-btn-gold" onClick={onDiscoverClick}>
                <span>Explore Our Story</span>
                <ArrowRight size={15} />
              </button>
              <div className="kj3d-region-tag">
                <MapPin size={13} />
                <span>Primary Sale &amp; Service: Karnataka</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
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
              src="./product-image.webp"
              alt="Kamadhenu Milk Junnu Powder Pack"
              width={680}
              height={823}
              loading="eager"
              decoding="async"
            />
          </div>
          <div className="kj3d-fallback__card kj3d-fallback__card--dish">
            <img
              src="./landing/food/traditional-junnu.webp"
              alt="Traditional Junnu Dessert"
              width={900}
              height={672}
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
