import React, { useEffect, useContext, lazy, Suspense } from 'react';
import { useLocation, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AppContext } from './context/AppContext';

// Shell - always needed, kept in the main bundle.
import Navbar from './components/Navbar';
import Footer from './components/Footer';
const AuthModal = lazy(() => import('./components/AuthModal'));
const IndiaKits = lazy(() => import('./pages/IndiaKits'));
const MarriageBiodata = lazy(() => import('./pages/MarriageBiodata'));
const AccessPlans = lazy(() => import('./pages/AccessPlans'));
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import UpgradeNudge from './components/UpgradeNudge';
import NotFound from './pages/NotFound';
import DashboardLayout from './components/dashboard/DashboardLayout';

// Home is the landing/LCP page - keep it in the main bundle for instant paint.
import Home from './pages/Home';
import { GENERATORS } from './pages/generators/generators';

// Every other route is code-split (loaded on demand) so the first page load
// doesn't ship the Studio, PDF editor, Business Hub, charts, etc.
const Collections = lazy(() => import('./pages/Collections'));
const BusinessHub = lazy(() => import('./business/BusinessHub'));
const BusinessHelp = lazy(() => import('./business/BusinessHelp'));
const BusinessLanding = lazy(() => import('./business/BusinessLanding'));
const PdfEditor = lazy(() => import('./pdfeditor/PdfEditor'));
const Contact = lazy(() => import('./pages/Contact'));
const Legal = lazy(() => import('./pages/Legal'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));
const License = lazy(() => import('./pages/License'));
const Licenses = lazy(() => import('./pages/Licenses'));
const Dmca = lazy(() => import('./pages/Dmca'));
const Status = lazy(() => import('./pages/Status'));
const Waitlist = lazy(() => import('./pages/Waitlist'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Products = lazy(() => import('./pages/Products'));
const Favorites = lazy(() => import('./pages/Favorites'));
const CarouselDesigner = lazy(() => import('./pages/CarouselDesigner'));
const SocialExports = lazy(() => import('./pages/SocialExports'));
const DashboardHome = lazy(() => import('./pages/DashboardHome'));
const DashboardSearch = lazy(() => import('./pages/DashboardSearch'));
const BackgroundGenerator = lazy(() => import('./pages/BackgroundGenerator'));
const Profile = lazy(() => import('./pages/Profile'));
const GradientGenerator = lazy(() => import('./pages/GradientGenerator'));
const FreeTools = lazy(() => import('./pages/FreeTools'));
const ToolPage = lazy(() => import('./pages/ToolPage'));
const Settings = lazy(() => import('./pages/Settings'));
const TemplatesIndex = lazy(() => import('./pages/templates/TemplatesIndex'));
const TemplateCategory = lazy(() => import('./pages/templates/TemplateCategory'));
const GeneratorPage = lazy(() => import('./pages/generators/GeneratorPage'));
const Help = lazy(() => import('./pages/Help'));
const About = lazy(() => import('./pages/About'));
const PikVideo = lazy(() => import('./pages/PikVideo'));
const Studio = lazy(() => import('./pages/Studio'));
const GradientToolPage = lazy(() => import('./pages/GradientToolPage'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Search = lazy(() => import('./pages/Search'));
const MyQrCodes = lazy(() => import('./pages/MyQrCodes'));
const PikfinderForZoho = lazy(() => import('./pages/PikfinderForZoho'));
const Admin = lazy(() => import('./pages/Admin'));
const McpHub = lazy(() => import('./pages/McpHub'));
const PluginsDirectory = lazy(() => import('./pages/PluginsDirectory'));
const DevelopersApi = lazy(() => import('./pages/DevelopersApi'));

// PikCircle — Creative Community
const CommunityLayout = lazy(() => import('./community/CommunityLayout'));
const CommunityFeed = lazy(() => import('./community/CommunityFeed'));
const CommunityExplore = lazy(() => import('./community/CommunityExplore'));
const PostDetail = lazy(() => import('./community/PostDetail'));
const CreatePost = lazy(() => import('./community/CreatePost'));
const CreatorProfile = lazy(() => import('./community/CreatorProfile'));
const SavedPosts = lazy(() => import('./community/SavedPosts'));
const CommunityNotifications = lazy(() => import('./community/CommunityNotifications'));

import EcosystemModals from './components/EcosystemModals';


function App() {
  const route = useLocation();
  useEffect(() => {
    if(window.parent === window) return;
    let origin = window.location.ancestorOrigins?.[0];
    if (!origin && document.referrer) origin = new URL(document.referrer).origin;
    if (!['https://studio.pikfinder.com', 'https://pdf.pikfinder.com', 'https://pikcircle.pikfinder.com'].includes(origin)) return;
    window.parent.postMessage({ type: 'pf-navigation', url: window.location.href }, origin);
  },[route]);
  const { isAuthModalOpen, isLoggedIn } = useContext(AppContext);

  return (
    <>
      <ScrollToTop />
      <UpgradeNudge />
      
      <ErrorBoundary>
      <Suspense fallback={<div className="route-suspense" aria-busy="true" />}>
      <Routes>
        <Route path="/video-editor" element={<PikVideo />} />
        <Route path="/studio" element={<Studio />} />
        
        {/* Authenticated Dashboard Routes */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="carousel" element={<CarouselDesigner />} />
          <Route path="social-exports" element={<SocialExports />} />
          <Route path="search" element={<DashboardSearch />} />
        </Route>

        {/* Public / Main Application Routes (Unified Layout with Navbar & Footer) */}
        <Route element={
          <>
            <Navbar />
            <main className="site-main">
              <Outlet />
            </main>
            <Footer />
          </>
        }>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/license" element={<License />} />
          <Route path="/licenses" element={<Licenses />} />
          <Route path="/dmca" element={<Dmca />} />
          <Route path="/status" element={<Status />} />
          <Route path="/billing" element={<Navigate to="/pricing" replace />} />
          <Route path="/exam-form-kit" element={<IndiaKits key="exam" kind="exam"/>}/>
          <Route path="/ats-resume-maker" element={<IndiaKits key="resume" kind="resume"/>}/>
          <Route path="/bulk-certificates-id-cards" element={<IndiaKits key="batch" kind="batch"/>}/>
          <Route path="/marriage-biodata-maker" element={<MarriageBiodata />} />
          <Route path="/pricing" element={<AccessPlans />} />
          <Route path="/waitlist" element={<Navigate to="/pricing" replace />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/products" element={<Products />} />
          <Route path="/backgrounds" element={<BackgroundGenerator />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/gradient" element={<GradientGenerator />} />
          <Route path="/tools/gradient-generator" element={<GradientToolPage />} />
          <Route path="/tools" element={<FreeTools />} />
          <Route path="/tools/:slug" element={<ToolPage />} />
          <Route path="/qr-code" element={<Navigate to="/tools/qr-code-generator" replace />} />
          <Route path="/qr-code-generator" element={<Navigate to="/tools/qr-code-generator" replace />} />
          <Route path="/qr" element={<Navigate to="/tools/qr-code-generator" replace />} />
          <Route path="/qr-codes" element={<MyQrCodes />} />
          <Route path="/support" element={<Navigate to="/contact" replace />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/help" element={<Help />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/about" element={<About />} />
          <Route path="/business-automation" element={<BusinessLanding />} />
          <Route path="/pikfinder-for-zoho" element={<PikfinderForZoho />} />
          <Route path="/for-zoho" element={<Navigate to="/pikfinder-for-zoho" replace />} />
          <Route path="/business" element={<BusinessHub />} />
          <Route path="/business/help" element={<BusinessHelp />} />
          <Route path="/pdf-editor" element={<PdfEditor />} />
          <Route path="/templates" element={<TemplatesIndex />} />
          <Route path="/templates/:slug" element={<TemplateCategory />} />
          <Route path="/mcp" element={<McpHub />} />
          <Route path="/plugins" element={<PluginsDirectory />} />
          <Route path="/integrations" element={<Navigate to="/plugins" replace />} />
          <Route path="/developers" element={<DevelopersApi />} />
          <Route path="/api" element={<Navigate to="/developers" replace />} />
          <Route path="/api-docs" element={<Navigate to="/developers" replace />} />
          {GENERATORS.map((g) => (
            <Route key={g.slug} path={`/${g.slug}`} element={<GeneratorPage slug={g.slug} />} />
          ))}

          {/* PikCircle Creative Community Routes */}
          <Route path="/community" element={<CommunityLayout />}>
            <Route index element={<CommunityFeed />} />
            <Route path="explore" element={<CommunityExplore />} />
            <Route path="post/:postId" element={<PostDetail />} />
            <Route path="create" element={<CreatePost />} />
            <Route path="profile/:username" element={<CreatorProfile />} />
            <Route path="saved" element={<SavedPosts />} />
            <Route path="notifications" element={<CommunityNotifications />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </Suspense>
      </ErrorBoundary>

      {/* Global Modals */}
      {isAuthModalOpen && <Suspense fallback={<div role="status" className="route-suspense">Opening account...</div>}><AuthModal /></Suspense>}
      <EcosystemModals />
    </>
  );
}

export default App;
