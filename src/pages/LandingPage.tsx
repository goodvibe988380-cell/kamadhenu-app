import React, { Suspense, lazy, useCallback } from 'react';
import Navbar from '@/components/landing/Navbar';
import StorySection from '@/components/landing/StorySection';
import CowStory from '@/components/landing/CowStory';
import MilkJourney from '@/components/landing/MilkJourney';
import JunnuStory from '@/components/landing/JunnuStory';
import ProductShowcase from '@/components/landing/ProductShowcase';
import PreparationGuide from '@/components/landing/PreparationGuide';
import QualitySection from '@/components/landing/QualitySection';
import ServiceRegion from '@/components/landing/ServiceRegion';
import CallToAction from '@/components/landing/CallToAction';
import ProprietorContact from '@/components/landing/ProprietorContact';
import Footer from '@/components/landing/Footer';
import { WebGLFallbackExperience } from '@/components/three/LoadingScreen';
import '@/styles/landing.css';

const Interactive3DExperience = lazy(
  () => import('@/components/three/Interactive3DExperience')
);

interface LandingPageProps {
  onLoginClick: () => void;
  onDashboardClick?: () => void;
  isAuthenticated?: boolean;
}

const LandingPage: React.FC<LandingPageProps> = ({
  onLoginClick,
  onDashboardClick,
  isAuthenticated = false,
}) => {
  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleExploreStory = useCallback(() => {
    scrollToSection('our-story');
  }, [scrollToSection]);

  const handleDiscoverProduct = useCallback(() => {
    scrollToSection('our-product');
  }, [scrollToSection]);

  const handleContactSection = useCallback(() => {
    scrollToSection('contact');
  }, [scrollToSection]);

  return (
    <div className="kj-landing">
      <Navbar
        onLoginClick={onLoginClick}
        onDashboardClick={onDashboardClick}
        isAuthenticated={isAuthenticated}
      />
      <Suspense
        fallback={
          <WebGLFallbackExperience
            onOrderClick={isAuthenticated && onDashboardClick ? onDashboardClick : onLoginClick}
            onDiscoverClick={handleExploreStory}
            isAuthenticated={isAuthenticated}
          />
        }
      >
        <Interactive3DExperience
          onOrderClick={isAuthenticated && onDashboardClick ? onDashboardClick : onLoginClick}
          onDiscoverClick={handleExploreStory}
          isAuthenticated={isAuthenticated}
        />
      </Suspense>
      <StorySection />
      <CowStory />
      <MilkJourney />
      <JunnuStory />
      <ProductShowcase
        onLoginClick={isAuthenticated && onDashboardClick ? onDashboardClick : onLoginClick}
        isAuthenticated={isAuthenticated}
      />
      <PreparationGuide />
      <QualitySection />
      <ServiceRegion
        onLoginClick={isAuthenticated && onDashboardClick ? onDashboardClick : onLoginClick}
        onContactClick={handleContactSection}
        isAuthenticated={isAuthenticated}
      />
      <CallToAction
        onExploreProduct={handleDiscoverProduct}
        onLoginClick={isAuthenticated && onDashboardClick ? onDashboardClick : onLoginClick}
        isAuthenticated={isAuthenticated}
      />
      <ProprietorContact />
      <Footer
        onLoginClick={isAuthenticated && onDashboardClick ? onDashboardClick : onLoginClick}
        isAuthenticated={isAuthenticated}
      />
    </div>
  );
};

export default LandingPage;
