import { useEffect } from "react";
import { usePlayer } from "@/stores/player";

/** Global keyboard shortcuts. Ignored while typing in a field. */
export function useShortcuts(openSearch: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
        return;
      }
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.defaultPrevented) return; // a focused control (e.g. the seek dial) already handled it
      const p = usePlayer.getState();
      switch (e.key) {
        case " ":
        case "k":
          if (t?.tagName === "BUTTON" && e.key === " ") return;
          e.preventDefault();
          p.toggle();
          break;
        case "ArrowRight":
          if (e.shiftKey) p.next();
          else p.seekTo(Math.min(p.position + 10, p.duration || p.position + 10));
          break;
        case "ArrowLeft":
          if (e.shiftKey) p.prev();
          else p.seekTo(p.position - 10);
          break;
        case "ArrowUp":
          e.preventDefault();
          p.setVolume(Math.min(1, p.volume + 0.05));
          break;
        case "ArrowDown":
          e.preventDefault();
          p.setVolume(Math.max(0, p.volume - 0.05));
          break;
        case "m":
          p.toggleMute();
          break;
        case "s":
          p.toggleShuffle();
          break;
        case "r":
          p.cycleRepeat();
          break;
        case "f":
          p.setNowPlaying(!p.nowPlayingOpen);
          break;
        case "q":
          p.setQueueOpen(!p.queueOpen);
          break;
        case "/":
          e.preventDefault();
          openSearch();
          break;
        case "Escape":
          if (p.nowPlayingOpen) p.setNowPlaying(false);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);
}
