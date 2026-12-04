/**
 * Full-screen for the Now Playing sheet: hides the browser's address bar and tabs on phones and
 * tablets while the player is open. Browsers only allow this inside a tap, so `enterPlayerFullscreen`
 * must run synchronously in the click that opens the player.
 *
 * Skipped when it would do nothing useful: installed (standalone) apps already have no browser bars,
 * desktop pointers keep their window, and iPhone Safari has no element full-screen at all.
 */
type FsDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FsEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

let ours = false;

export function canUsePlayerFullscreen(
  w: Pick<Window, "matchMedia"> = window,
  el: FsEl = document.documentElement,
): boolean {
  if (!el.requestFullscreen && !el.webkitRequestFullscreen) return false;
  if (w.matchMedia("(display-mode: standalone)").matches) return false;
  if (w.matchMedia("(display-mode: fullscreen)").matches) return false;
  return w.matchMedia("(pointer: coarse)").matches;
}

const current = (d: FsDoc) => d.fullscreenElement ?? d.webkitFullscreenElement ?? null;

export function enterPlayerFullscreen(): void {
  const d = document as FsDoc;
  const el = d.documentElement as FsEl;
  if (current(d) || !canUsePlayerFullscreen(window, el)) return;
  try {
    const r = el.requestFullscreen
      ? el.requestFullscreen({ navigationUI: "hide" })
      : el.webkitRequestFullscreen?.();
    ours = true;
    // Refused (no gesture, user setting…): the player simply opens inside the browser as before.
    void Promise.resolve(r).catch(() => {
      ours = false;
    });
  } catch {
    ours = false;
  }
}

export function exitPlayerFullscreen(): void {
  const d = document as FsDoc;
  // Only undo full-screen we started; leave one the user chose (e.g. F11) alone.
  if (!ours) return;
  ours = false;
  if (!current(d)) return;
  try {
    const r = d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.();
    void Promise.resolve(r).catch(() => {});
  } catch {
    /* already out */
  }
}

if (typeof document !== "undefined") {
  // The user left full-screen themselves (Back, swipe): forget it so closing the player does nothing.
  const sync = () => {
    if (!current(document as FsDoc)) ours = false;
  };
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
}
