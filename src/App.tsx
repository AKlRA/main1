import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { ScrollTrigger } from './motion/gsap';
import { useScrollApi } from './motion/scrollContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import QuoteModal from './components/ui/QuoteModal';
import Home from './pages/Home';

const loadWork = () => import('./pages/WorkPage');
const loadTeam = () => import('./pages/TeamPage');
const loadQuote = () => import('./pages/QuotePage');
const WorkPage = lazy(loadWork);
const TeamPage = lazy(loadTeam);
const QuotePage = lazy(loadQuote);

export default function App() {
  const { pathname, hash } = useLocation();
  const { scrollTo } = useScrollApi();
  const navType = useNavigationType();

  // Deep links (/#work) land on their section once the page has laid out.
  useEffect(() => {
    if (!hash) return;
    const jump = () => { ScrollTrigger.refresh(); scrollTo(hash, { immediate: true }); };
    const timers = [window.setTimeout(jump, 120), window.setTimeout(jump, 700)];
    return () => timers.forEach(window.clearTimeout);
    // Only on first load; in-app hash navigation goes through the page transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (navType === 'POP' && !window.location.hash) scrollTo(0, { immediate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Fetch the other pages while idle so the transition never waits on the network.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const id = idle(() => { void loadWork(); void loadTeam(); void loadQuote(); });
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id);
  }, []);

  // Late layout changes (images, fonts, filtered grids) must re-measure every ScrollTrigger.
  useEffect(() => {
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    ro.observe(document.body);
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return (
    <>
      <a href="#main" className="btn fixed left-4 top-4 -translate-y-[calc(100%+2rem)] focus:translate-y-0" style={{ zIndex: 'var(--z-skip)' }}>Skip to content</a>
      <Navbar />
      <main id="main" key={pathname}>
        <Suspense fallback={<div className="min-h-[100svh]" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/work" element={<WorkPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/quote" element={<QuotePage />} />
            {/* Old address, still linked from elsewhere. */}
            <Route path="/pricing" element={<Navigate to="/quote" replace />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <QuoteModal />
      <Analytics />
      <SpeedInsights />
    </>
  );
}
