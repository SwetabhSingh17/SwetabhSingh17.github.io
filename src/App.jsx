import { useEffect } from 'react';
import Navbar from './components/Navbar';
import IntroHero from './components/IntroHero';
import ProfileSection from './components/ProfileSection';
import ProjectsDeck from './components/ProjectsDeck';
import CertificationsRoster from './components/CertificationsRoster';
import FooterSection from './components/FooterSection';

export default function App() {
  useEffect(() => {
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const targets = document.querySelectorAll('.reveal');

    if (reduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Navbar />
      <main>
        <IntroHero />
        <ProfileSection />
        <ProjectsDeck />
        <CertificationsRoster />
      </main>
      <FooterSection />
    </>
  );
}
