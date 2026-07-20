import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import { AppShell } from "./components/AppShell";
import { useNotificationScheduler } from "./hooks/useNotificationScheduler";
import { useMessageNotifications } from "./hooks/useMessageNotifications";
import { DashboardProvider, useDashboard } from "./state/DashboardContext";

const TodayPage = lazy(() =>
  import("./pages/TodayPage").then((module) => ({ default: module.TodayPage })),
);
const RoadmapPage = lazy(() =>
  import("./pages/RoadmapPage").then((module) => ({
    default: module.RoadmapPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import("./pages/AnalyticsPage").then((module) => ({
    default: module.AnalyticsPage,
  })),
);
const WeeklyReviewPage = lazy(() =>
  import("./pages/WeeklyReviewPage").then((module) => ({
    default: module.WeeklyReviewPage,
  })),
);
const MessagesPage = lazy(() =>
  import("./pages/MessagesPage").then((module) => ({
    default: module.MessagesPage,
  })),
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((module) => ({
    default: module.SettingsPage,
  })),
);
const MorePage = lazy(() =>
  import("./pages/MorePage").then((module) => ({ default: module.MorePage })),
);
const MeetingPage = lazy(() =>
  import("./pages/MeetingPage").then((module) => ({
    default: module.MeetingPage,
  })),
);
const PausesPage = lazy(() =>
  import("./pages/PausesPage").then((module) => ({
    default: module.PausesPage,
  })),
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((module) => ({
    default: module.LoginPage,
  })),
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
};

const AppRoutes = () => {
  const { state, session } = useDashboard();
  useNotificationScheduler();
  useMessageNotifications();
  return (
    <>
      <ScrollToTop />
      <Toaster position="top-right" theme={state.theme} richColors />
      <Suspense
        fallback={
          <div className="grid min-h-dvh place-items-center text-sm text-[var(--muted)]">
            Открываем раздел…
          </div>
        }
      >
        {!session ? (
          <LoginPage />
        ) : (
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<Navigate to="/today" replace />} />
              <Route path="today" element={<TodayPage />} />
              <Route path="roadmap" element={<RoadmapPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="weekly-review" element={<WeeklyReviewPage />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="more" element={<MorePage />} />
              <Route path="meeting" element={<MeetingPage />} />
              <Route path="pauses" element={<PausesPage />} />
              <Route path="*" element={<Navigate to="/today" replace />} />
            </Route>
          </Routes>
        )}
      </Suspense>
    </>
  );
};

function App() {
  return (
    <BrowserRouter>
      <DashboardProvider>
        <AppRoutes />
      </DashboardProvider>
    </BrowserRouter>
  );
}

export default App;
