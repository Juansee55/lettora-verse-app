import { useState, useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { syncUserProfile } from "@/lib/authProfile";
import { Session, User } from "@supabase/supabase-js";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import LoadingScreen from "@/components/LoadingScreen";
import ErrorBoundary from "@/components/ErrorBoundary";
import PageLoader from "@/components/PageLoader";
import { ScrollToTop } from "@/components/ScrollToTop";
import { useAutoCleanup } from "@/hooks/useAutoCleanup";
import { useSmartTV } from "@/hooks/useSmartTV";
import { BrowserProvider } from "@/components/browser/BrowserProvider";
import UpdateBanner from "@/components/UpdateBanner";
import VersionUpdateBanner from "@/components/VersionUpdateBanner";
import { InstallBanner, OfflineIndicator } from "@/components/pwa/PWAComponents";
import { useDailyCheckIn } from "@/hooks/useDailyCheckIn";
import { usePWA } from "@/hooks/usePWA";
import { useLinkInterceptor } from "@/hooks/useLinkInterceptor";
import { useOfflineMode } from "@/hooks/useOfflineMode";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { useNativePushNotifications } from "@/hooks/useNativePushNotifications";
import { useSessionTracker } from "@/hooks/useSessionTracker";
import { useSectionAnalytics } from "@/hooks/useSectionAnalytics";
import OfflineOverlay from "@/components/pwa/OfflineOverlay";
import OnboardingManager from "@/components/onboarding/OnboardingManager";
import ChristmasDecorations from "@/components/ChristmasDecorations";

const Onboarding = lazy(() => import("./pages/Onboarding"));
const Auth = lazy(() => import("./pages/Auth"));
const HomePage = lazy(() => import("./pages/Home"));
const ExplorePage = lazy(() => import("./pages/Explore"));
const LibraryPage = lazy(() => import("./pages/Library"));
const ChatsPage = lazy(() => import("./pages/Chats"));
const ChatConversationPage = lazy(() => import("./pages/ChatConversation"));
const ProfilePage = lazy(() => import("./pages/Profile"));
const BookDetailPage = lazy(() => import("./pages/BookDetail"));
const WritePage = lazy(() => import("./pages/Write"));
const WriteSelectorPage = lazy(() => import("./pages/WriteSelector"));
const AdvancedWritePage = lazy(() => import("./pages/AdvancedWrite"));
const MicrostoriesPage = lazy(() => import("./pages/Microstories"));
const MedalsPage = lazy(() => import("./pages/Medals"));
const UserProfilePage = lazy(() => import("./pages/UserProfile"));
const EditProfilePage = lazy(() => import("./pages/EditProfile"));
const AdminPage = lazy(() => import("./pages/Admin"));
const ChapterReaderPage = lazy(() => import("./pages/ChapterReader"));
const SettingsPage = lazy(() => import("./pages/Settings"));
const PrivacyCenterPage = lazy(() => import("./pages/PrivacyCenter"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicy"));
const PrivacyAuditPage = lazy(() => import("./pages/PrivacyAudit"));
const NotificationsPage = lazy(() => import("./pages/Notifications"));
const AdminsPage = lazy(() => import("./pages/Admins"));
const RecruitmentPage = lazy(() => import("./pages/Recruitment"));
const InventoryPage = lazy(() => import("./pages/Inventory"));
const HashtagPage = lazy(() => import("./pages/Hashtag"));
const TrendingHashtagsPage = lazy(() => import("./pages/TrendingHashtags"));
const PremiumThemesPage = lazy(() => import("./pages/PremiumThemes"));
const LevelsPage = lazy(() => import("./pages/Levels"));
const StaffBdayPage = lazy(() => import("./pages/StaffBday"));
const StaffContractsPage = lazy(() => import("./pages/StaffContracts"));
const NewsPage = lazy(() => import("./pages/News"));
const AdminChatPage = lazy(() => import("./pages/AdminChat"));
const EventRoomPage = lazy(() => import("./pages/EventRoom"));
const GangWarsPage = lazy(() => import("./pages/GangWars"));
const CommunityPage = lazy(() => import("./pages/Community"));
const TopRankingsPage = lazy(() => import("./pages/TopRankings"));
const NotFound = lazy(() => import("./pages/NotFound"));
const SocialLinksPage = lazy(() => import("./pages/SocialLinks"));
const ProposalsPage = lazy(() => import("./pages/Proposals"));
const ShopPage = lazy(() => import("./pages/Shop"));
const VerificationPage = lazy(() => import("./pages/Verification"));
const AppBuildsPage = lazy(() => import("./pages/AppBuilds"));
const AppVersionsPage = lazy(() => import("./pages/AppVersions"));
const TipSettingsPage = lazy(() => import("./pages/TipSettings"));
const LettoWalletPage = lazy(() => import("./pages/LettoWallet"));
const PresentSystemPage = lazy(() => import("./pages/PresentSystem"));
const FreeBooksPage = lazy(() => import("./pages/FreeBooks"));
const FreeBookReaderPage = lazy(() => import("./pages/FreeBookReader"));
const AccountsCenterPage = lazy(() => import("./pages/AccountsCenter"));
const LettoIAPage = lazy(() => import("./pages/LettoIA"));
const UniversesPage = lazy(() => import("./pages/Universes"));
const UniverseDetailPage = lazy(() => import("./pages/UniverseDetail"));
const AuthorBlogsPage = lazy(() => import("./pages/AuthorBlogs"));
const CollectibleCardsPage = lazy(() => import("./pages/CollectibleCards"));
const AmbassadorsPage = lazy(() => import("./pages/Ambassadors"));
const BetaReadersPage = lazy(() => import("./pages/BetaReaders"));
const WebcomicsPage = lazy(() => import("./pages/Webcomics"));
const PreordersPage = lazy(() => import("./pages/Preorders"));
const InteractiveStoryPage = lazy(() => import("./pages/InteractiveStory"));
const TVHomePage = lazy(() => import("./pages/TVHome"));
const TVBookPage = lazy(() => import("./pages/TVBook"));
const TVReaderPage = lazy(() => import("./pages/TVReader"));
const TVSearchPage = lazy(() => import("./pages/TVSearch"));
const TVSettingsPage = lazy(() => import("./pages/TVSettings"));
const queryClient = new QueryClient();

const AppContent = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);

  useAutoCleanup();
  const isTV = useSmartTV();
  useDailyCheckIn();
  useLinkInterceptor();
  useSessionTracker();
  useSectionAnalytics();
  
  const { isOffline } = useOfflineMode();
  useRealtimeNotifications(user?.id || null);
  useNativePushNotifications(user?.id || null);

  const { pushSupported, pushSubscribed, notificationPermission, subscribePush } = usePWA();
  useEffect(() => {
    if (!user) return;
    if (!pushSupported) return;
    if (pushSubscribed) return;
    if (notificationPermission !== "default") return;
    const t = setTimeout(() => { subscribePush().catch(() => {}); }, 4000);
    return () => clearTimeout(t);
  }, [user, pushSupported, pushSubscribed, notificationPermission, subscribePush]);

  useEffect(() => {
    const seen = localStorage.getItem("lettora_onboarding_seen");
    setHasSeenOnboarding(seen === "true");

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          void syncUserProfile(session.user);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        void syncUserProfile(session.user);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const markOnboardingSeen = () => {
    localStorage.setItem("lettora_onboarding_seen", "true");
    setHasSeenOnboarding(true);
  };

  if (loading || hasSeenOnboarding === null) {
    return <LoadingScreen />;
  }

  // Redirección automática a la interfaz Smart TV.
  if (
    isTV &&
    typeof window !== "undefined" &&
    !window.location.pathname.startsWith("/tv")
  ) {
    return <Navigate to="/tv" replace />;
  }

  return (
    <>
      <ChristmasDecorations />
      <OfflineOverlay isOffline={isOffline} />
      <OnboardingManager userId={user?.id ?? null} />
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
      {/* Smart TV */}
      <Route path="/tv" element={<TVHomePage />} />
      <Route path="/tv/search" element={<TVSearchPage />} />
      <Route path="/tv/settings" element={<TVSettingsPage />} />
      <Route path="/tv/book/:id" element={<TVBookPage />} />
      <Route path="/tv/book/:bookId/chapter/:chapterNumber" element={<TVReaderPage />} />
      <Route path="/" element={!hasSeenOnboarding ? <Onboarding onComplete={markOnboardingSeen} /> : <Navigate to="/home" replace />} />
      <Route path="/index" element={<Navigate to="/home" replace />} />
      <Route path="/auth" element={user ? <Navigate to="/home" replace /> : <Auth />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/explore" element={user ? <ExplorePage /> : <Navigate to="/auth" replace />} />
      <Route path="/library" element={user ? <LibraryPage /> : <Navigate to="/auth" replace />} />
      <Route path="/chats" element={user ? <ChatsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/chat/:conversationId" element={user ? <ChatConversationPage /> : <Navigate to="/auth" replace />} />
      <Route path="/profile" element={user ? <ProfilePage /> : <Navigate to="/auth" replace />} />
      <Route path="/book/:id" element={user ? <BookDetailPage /> : <Navigate to="/auth" replace />} />
      <Route path="/book/:bookId/chapter/:chapterNumber" element={user ? <ChapterReaderPage /> : <Navigate to="/auth" replace />} />
      <Route path="/write" element={user ? <WriteSelectorPage /> : <Navigate to="/auth" replace />} />
      <Route path="/write/new" element={user ? <WritePage /> : <Navigate to="/auth" replace />} />
      <Route path="/write/advanced" element={user ? <AdvancedWritePage /> : <Navigate to="/auth" replace />} />
      <Route path="/write/advanced/:bookId" element={user ? <AdvancedWritePage /> : <Navigate to="/auth" replace />} />
      <Route path="/microstories" element={user ? <MicrostoriesPage /> : <Navigate to="/auth" replace />} />
      <Route path="/medals" element={user ? <MedalsPage /> : <Navigate to="/auth" replace />} />
      
      <Route path="/user/:userId" element={user ? <UserProfilePage /> : <Navigate to="/auth" replace />} />
      <Route path="/edit-profile" element={user ? <EditProfilePage /> : <Navigate to="/auth" replace />} />
      <Route path="/settings" element={user ? <SettingsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/settings/privacy" element={user ? <PrivacyCenterPage /> : <Navigate to="/auth" replace />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/privacy-audit" element={user ? <PrivacyAuditPage /> : <Navigate to="/auth" replace />} />
      <Route path="/admin" element={user ? <AdminPage /> : <Navigate to="/auth" replace />} />
      <Route path="/notifications" element={user ? <NotificationsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/admins" element={user ? <AdminsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/recruitment" element={<RecruitmentPage />} />
      <Route path="/inventory" element={user ? <InventoryPage /> : <Navigate to="/auth" replace />} />
      <Route path="/presentes" element={user ? <PresentSystemPage /> : <Navigate to="/auth" replace />} />
      <Route path="/hashtag/:tag" element={user ? <HashtagPage /> : <Navigate to="/auth" replace />} />
      <Route path="/trending" element={user ? <TrendingHashtagsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/premium-themes" element={user ? <PremiumThemesPage /> : <Navigate to="/auth" replace />} />
      <Route path="/levels" element={user ? <LevelsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/staff-bday" element={user ? <StaffBdayPage /> : <Navigate to="/auth" replace />} />
      <Route path="/staff-contracts" element={user ? <StaffContractsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/news" element={user ? <NewsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/admin-chat" element={user ? <AdminChatPage /> : <Navigate to="/auth" replace />} />
      <Route path="/event/:eventId" element={user ? <EventRoomPage /> : <Navigate to="/auth" replace />} />
      <Route path="/gang-wars" element={user ? <GangWarsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/community" element={user ? <CommunityPage /> : <Navigate to="/auth" replace />} />
      <Route path="/top-rankings" element={user ? <TopRankingsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/social-links" element={user ? <SocialLinksPage /> : <Navigate to="/auth" replace />} />
      <Route path="/proposals" element={user ? <ProposalsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/shop" element={user ? <ShopPage /> : <Navigate to="/auth" replace />} />
      <Route path="/verification" element={user ? <VerificationPage /> : <Navigate to="/auth" replace />} />
      <Route path="/app-builds" element={user ? <AppBuildsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/app-versions" element={user ? <AppVersionsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/settings/tips" element={user ? <TipSettingsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/settings/wallet" element={user ? <LettoWalletPage /> : <Navigate to="/auth" replace />} />
      <Route path="/accounts-center" element={user ? <AccountsCenterPage /> : <Navigate to="/auth" replace />} />
      <Route path="/lettoia" element={user ? <LettoIAPage /> : <Navigate to="/auth" replace />} />
      <Route path="/free-books" element={<FreeBooksPage />} />
      <Route path="/free-books/:id" element={<FreeBookReaderPage />} />
      <Route path="/universes" element={user ? <UniversesPage /> : <Navigate to="/auth" replace />} />
      <Route path="/universes/:id" element={user ? <UniverseDetailPage /> : <Navigate to="/auth" replace />} />
      <Route path="/blogs" element={user ? <AuthorBlogsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/cards" element={user ? <CollectibleCardsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/ambassadors" element={user ? <AmbassadorsPage /> : <Navigate to="/auth" replace />} />
      <Route path="/beta-readers" element={user ? <BetaReadersPage /> : <Navigate to="/auth" replace />} />
      <Route path="/webcomics" element={<WebcomicsPage />} />
      <Route path="/preorders" element={user ? <PreordersPage /> : <Navigate to="/auth" replace />} />
      <Route path="/interactive/:chapterId" element={user ? <InteractiveStoryPage /> : <Navigate to="/auth" replace />} />
      <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
            <BrowserProvider>
              <UpdateBanner />
              <VersionUpdateBanner />
              <OfflineIndicator />
              <InstallBanner />
              <ScrollToTop />
              <AppContent />
            </BrowserProvider>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
