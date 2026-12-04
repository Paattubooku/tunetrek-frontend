import { MotionConfig } from "motion/react";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { lazy, Suspense, useEffect } from "react";
import { useSyncLanguages } from "@/hooks/use-sync-languages";
import { createBrowserRouter, RouterProvider } from "react-router";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PageSpinner } from "@/pages/_shared";
import RouteError from "@/pages/RouteError";
import { applyTheme, usePrefs } from "@/stores/prefs";

const Home = lazy(() => import("@/pages/Home"));
const Search = lazy(() => import("@/pages/Search"));
const AlbumPage = lazy(() => import("@/pages/Album"));
const PlaylistPage = lazy(() => import("@/pages/Playlist"));
const ArtistPage = lazy(() => import("@/pages/Artist"));
const SongPage = lazy(() => import("@/pages/Song"));
const Radio = lazy(() => import("@/pages/Radio"));
const Library = lazy(() => import("@/pages/Library"));
const MyPlaylist = lazy(() => import("@/pages/MyPlaylist"));
const MixPage = lazy(() => import("@/pages/Mix"));
const Settings = lazy(() => import("@/pages/Settings"));
const Login = lazy(() => import("@/pages/auth/Login"));
const Register = lazy(() => import("@/pages/auth/Register"));
const Forgot = lazy(() => import("@/pages/auth/Forgot"));
const Reset = lazy(() => import("@/pages/auth/Reset"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const s = (el: React.ReactNode) => <Suspense fallback={<PageSpinner />}>{el}</Suspense>;

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      {
        // A crash inside a page keeps the app shell (nav + player) and shows the error in place.
        errorElement: <RouteError />,
        children: [
          { path: "/", element: s(<Home />) },
          { path: "/search", element: s(<Search />) },
          { path: "/album/:id", element: s(<AlbumPage />) },
          { path: "/playlist/:id", element: s(<PlaylistPage />) },
          { path: "/artist/:id", element: s(<ArtistPage />) },
          { path: "/song/:id", element: s(<SongPage />) },
          { path: "/radio", element: s(<Radio />) },
          { path: "/library", element: s(<Library />) },
          { path: "/library/playlists/:id", element: s(<MyPlaylist />) },
          { path: "/mix/:id", element: s(<MixPage />) },
          { path: "/settings", element: s(<Settings />) },
          { path: "*", element: s(<NotFound />) },
        ],
      },
    ],
  },
  { path: "/login", element: s(<Login />), errorElement: <RouteError /> },
  { path: "/register", element: s(<Register />), errorElement: <RouteError /> },
  { path: "/forgot-password", element: s(<Forgot />), errorElement: <RouteError /> },
  { path: "/reset-password", element: s(<Reset />), errorElement: <RouteError /> },
]);

export function App() {
  const theme = usePrefs((p) => p.theme);
  useSyncLanguages();
  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll>
        <TooltipProvider>
          <RouterProvider router={router} />
          <Toaster position="top-center" theme={theme === "system" ? "system" : theme} richColors closeButton toastOptions={{ className: "!rounded-2xl !font-sans" }} />
        </TooltipProvider>
      </SmoothScroll>
    </MotionConfig>
  );
}
