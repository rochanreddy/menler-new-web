import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { FDE_PATH } from './lib/routes';
import { useEffect, useRef, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import Navbar from './components/layout/Navbar';
import PageLoader from './components/common/PageLoader';
import { ToastProvider } from './components/common/Toast';
import { ApplyProvider } from './components/common/ApplyContext';

const Home = lazy(() => import('./pages/Home'));
const Kickstarter = lazy(() => import('./pages/Kickstarter'));
const KickstarterLanding = lazy(() => import('./pages/KickstarterLanding'));
const CampaignBySlug = lazy(() => import('./pages/CampaignBySlug'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Generalist = lazy(() => import('./pages/Generalist'));
const GeneralistCampaign = lazy(() => import('./pages/GeneralistCampaign'));
const GeneralistCampaignThanks = lazy(() => import('./pages/GeneralistCampaignThanks'));
const KickstarterCampaign = lazy(() => import('./pages/KickstarterCampaign'));
const KickstarterCampaign2 = lazy(() => import('./pages/KickstarterCampaign2'));
const EngineeringCampaign = lazy(() => import('./pages/EngineeringCampaign'));
const EngineeringCampaignThanks = lazy(() => import('./pages/EngineeringCampaignThanks'));
const AgentsWorkshopCampaign = lazy(() => import('./pages/AgentsWorkshopCampaign'));
const Engineering = lazy(() => import('./pages/Engineering'));

const Projects = lazy(() => import('./pages/Projects'));
const Outcomes = lazy(() => import('./pages/Outcomes'));
const Aptitude = lazy(() => import('./pages/Aptitude'));
const Report = lazy(() => import('./pages/Report'));
const Join = lazy(() => import('./pages/Join'));
const Resources = lazy(() => import('./pages/Resources'));
const Blog = lazy(() => import('./pages/Blog'));
const Community = lazy(() => import('./pages/Community'));
const Events = lazy(() => import('./pages/Events'));
const BlogArticle = lazy(() => import('./pages/BlogArticle'));
const About = lazy(() => import('./pages/About'));
const Courses = lazy(() => import('./pages/Courses'));
const Admin = lazy(() => import('./pages/Admin'));
const BlogPortal = lazy(() => import('./pages/BlogPortal'));
const PdfPage = lazy(() => import('./pages/PdfPage'));
const Policy = lazy(() => import('./pages/Policy'));
const PayTest = lazy(() => import('./pages/PayTest'));
const NotFound = lazy(() => import('./pages/NotFound'));

function ScrollToTop() {
  const { pathname } = useLocation();
  const firstRun = useRef(true);
  useEffect(() => {
    // Jump to top instantly on navigation. Use Lenis if it's running so its
    // internal scroll state stays in sync; otherwise fall back to the native API.
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
    // Move focus to main on navigation so keyboard / screen-reader users
    // land at the start of the new page's content.
    const main = document.getElementById('main');
    if (main) main.focus({ preventScroll: true });
    // Meta Pixel: fire a PageView on each client-side route change (the base
    // pixel in index.html only fires on the initial hard load). Skip the first
    // run so we don't double-count that initial PageView.
    if (firstRun.current) firstRun.current = false;
    else if (typeof window.fbq === 'function') window.fbq('track', 'PageView');
  }, [pathname]);
  return null;
}

export default function App() {
  // The admin is tables and lists that scroll on their own. Lenis takes the mouse
  // wheel for the whole page, so there they moved only by dragging the bar.
  const { pathname } = useLocation();
  const nativeScroll = /^\/(admin|blog-portal)(\/|$)/.test(pathname);

  // ── Site-wide momentum smooth scrolling (Lenis) ──
  // Honours prefers-reduced-motion (skips entirely → native scroll). The
  // instance is exposed on window.__lenis so navigation + in-page scrolls
  // (e.g. scroll-into-view on the Kickstarter/Generalist curriculums) can drive it.
  useEffect(() => {
    if (nativeScroll) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      // Shorter glide so scroll tracks the wheel closely instead of feeling
      // floaty/laggy; the ease-out keeps it smooth without the long tail.
      duration: 1.0,
      smoothWheel: true,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      wheelMultiplier: 1,
    });
    window.__lenis = lenis;
    let raf;
    const loop = (time) => { lenis.raf(time); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, [nativeScroll]);

  return (
    <ToastProvider>
      <ApplyProvider>
      <a className="skip-link" href="#main">Skip to content</a>
      <ScrollToTop />
      <Navbar />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/kickstarter" element={<Kickstarter />} />
            <Route path="/ai-kickstarter" element={<KickstarterLanding />} />
            {/* Before /campaign/:slug — this page is its own route, not a slug. */}
            <Route path="/campaign/ai-claude-generalist" element={<GeneralistCampaign />} />
            {/* A URL of its own so an ad conversion has a destination to fire
                on. Two segments, so /campaign/:slug can't swallow it. */}
            <Route path="/campaign/ai-claude-generalist/thank-you" element={<GeneralistCampaignThanks />} />
            <Route path="/campaign/ai-kickstarter" element={<KickstarterCampaign />} />
            <Route path="/campaign/kickstarter" element={<KickstarterCampaign2 />} />
            <Route path="/campaign/ai-engineering" element={<EngineeringCampaign />} />
            <Route path="/campaign/ai-engineering/thank-you" element={<EngineeringCampaignThanks />} />
            <Route path="/campaign/build-like-an-ai-fde" element={<AgentsWorkshopCampaign />} />
            {/* The document decides its own design — classic, or the paid
                masterclass layout. See CampaignBySlug. */}
            <Route path="/campaign/:slug" element={<CampaignBySlug />} />
            <Route path="/checkout" element={<Checkout />} />
            {/* Where a completed paid registration lands. A path, not a query
                string, so the Meta Pixel PageView fires (see RouteChange) and
                an ads URL rule on "webinar_paid" can match it. */}
            <Route path="/checkout/:done" element={<Checkout />} />
            <Route path="/generalist" element={<Generalist />} />
            <Route path={FDE_PATH} element={<Engineering />} />
            {/* The course page's old address. vercel.json answers it with a
                permanent redirect for direct visits; this covers in-app links. */}
            <Route path="/engineering" element={<Navigate to={FDE_PATH} replace />} />
            <Route path="/ai-forward-deployed-engineer-course" element={<Navigate to={FDE_PATH} replace />} />
            <Route path="/ai-engineering-course" element={<Navigate to={FDE_PATH} replace />} />
            <Route path="/projects/:slug" element={<Projects />} />
            <Route path="/outcomes" element={<Outcomes />} />
            <Route path="/aptitude" element={<Aptitude />} />
            <Route path="/report/:id" element={<Report />} />
            <Route path="/join" element={<Join />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/community" element={<Community />} />
            <Route path="/events" element={<Events />} />
            <Route path="/blog" element={<Blog />} />
            {/* Before /blog/:slug — a two-segment path can't be a slug. */}
            <Route path="/blog/preview/:token" element={<BlogArticle preview />} />
            <Route path="/blog/:slug" element={<BlogArticle />} />
            <Route path="/about" element={<About />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/blog-portal" element={<BlogPortal />} />
            <Route path="/pay-test" element={<PayTest />} />
            {/* A PDF shared from the admin: details first, then the PDF. */}
            <Route path="/free/:slug" element={<PdfPage />} />
            <Route path="/policy/:slug" element={<Policy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      </ApplyProvider>
    </ToastProvider>
  );
}
