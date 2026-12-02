import React from 'react';
import { serviceRegion } from '@/data/landingContent';
import { useScrollReveal } from './useScrollReveal';
import { MapPin, ShoppingBag, ShieldCheck, Award, ArrowRight } from 'lucide-react';

interface ServiceRegionProps {
  onLoginClick: () => void;
  onContactClick: () => void;
  isAuthenticated?: boolean;
}

const ServiceRegion: React.FC<ServiceRegionProps> = ({
  onLoginClick,
  onContactClick,
  isAuthenticated = false,
}) => {
  const ref = useScrollReveal();
  const pillarIcons = [ShoppingBag, ShieldCheck, Award];

  return (
    <section id="service-area" className="kj-section kj-service-section kj-section--ivory">
      <div className="kj-section__inner" ref={ref}>
        {/* Section Header */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div className="kj-service__tag kj-fade-in">
            <MapPin size={14} style={{ color: 'var(--kj-gold-dark)' }} />
            <span>{serviceRegion.tag}</span>
          </div>
          <h2
            className="kj-heading-section kj-fade-in kj-fade-in-delay-1"
            style={{ display: 'inline-block' }}
          >
            {serviceRegion.heading}
          </h2>
          <p
            className="kj-text-body-center kj-fade-in kj-fade-in-delay-2"
            style={{ marginTop: '20px' }}
          >
            {serviceRegion.supporting}
          </p>
        </div>

        {/* Regional Spotlight Banner */}
        <div className="kj-service-banner kj-fade-in kj-fade-in-delay-2">
          <div className="kj-service-banner__main">
            <div className="kj-service-banner__icon" aria-hidden="true">
              <MapPin size={28} strokeWidth={1.8} />
            </div>
            <div>
              <div className="kj-service-banner__pill">{serviceRegion.primaryBadge}</div>
              <h3 className="kj-service-banner__title">{serviceRegion.summaryTitle}</h3>
              <p className="kj-service-banner__desc">{serviceRegion.summaryDescription}</p>
            </div>
          </div>

          <div className="kj-service-banner__actions">
            <button
              type="button"
              className="kj-btn-green"
              onClick={onContactClick}
              style={{ whiteSpace: 'nowrap' }}
            >
              <span>{serviceRegion.actionPrimary}</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="kj-service-btn-outline"
              onClick={onLoginClick}
              style={{ whiteSpace: 'nowrap' }}
            >
              <span>{isAuthenticated ? 'Go to Dashboard' : serviceRegion.actionSecondary}</span>
            </button>
          </div>
        </div>

        {/* Three Regional Pillars */}
        <div className="kj-service-grid">
          {serviceRegion.pillars.map((pillar, index) => {
            const IconComp = pillarIcons[index % pillarIcons.length];
            return (
              <div
                key={pillar.title}
                className={`kj-service-card kj-fade-in kj-fade-in-delay-${Math.min(index + 1, 4)}`}
              >
                <div className="kj-service-card__icon">
                  <IconComp size={22} strokeWidth={1.8} />
                </div>
                <h3 className="kj-service-card__title">{pillar.title}</h3>
                <p className="kj-service-card__desc">{pillar.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServiceRegion;
