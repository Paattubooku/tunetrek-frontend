import { useLenis } from "lenis/react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect } from "react";
import { useLocation, useOutlet } from "react-router";
import { AudioEngine } from "@/components/player/AudioEngine";
import { SleepEngine } from "@/components/player/SleepEngine";
import { MiniPlayer } from "@/components/player/MiniPlayer";
import { NowPlaying } from "@/components/player/NowPlaying";
import { QueuePanel } from "@/components/player/QueuePanel";
import { useShortcuts } from "@/hooks/use-shortcuts";
import { usePlayer } from "@/stores/player";
import { useUI } from "@/stores/ui";
import { MobileNav } from "./MobileNav";
import { NewPlaylistDialog } from "./NewPlaylistDialog";
import { SearchPalette } from "./SearchPalette";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/** App frame: sidebar + top bar + animated page outlet + persistent player. */
export function AppShell() {
  const location = useLocation();
  const outlet = useOutlet();
  const hasTrack = usePlayer((s) => s.queue.length > 0);
  const setSearch = useUI((u) => u.setSearchOpen);
  useShortcuts(useCallback(() => setSearch(true), [setSearch]));
  const lenis = useLenis();
  useEffect(() => {
    // New page: start at the top instantly (no smooth scroll from the old page's position).
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0 });
    usePlayer.getState().setNowPlaying(false);
  }, [location.pathname, lenis]);

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <TopBar />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={hasTrack ? "flex-1 px-4 pb-44 sm:px-6 md:pb-32 lg:px-8" : "flex-1 px-4 pb-28 sm:px-6 md:pb-12 lg:px-8"}
          >
            {outlet}
          </motion.main>
        </AnimatePresence>
      </div>
      <MobileNav />
      <MiniPlayer />
      <NowPlaying />
      <QueuePanel />
      <SearchPalette />
      <NewPlaylistDialog />
      <AudioEngine />
      <SleepEngine />
    </div>
  );
}
