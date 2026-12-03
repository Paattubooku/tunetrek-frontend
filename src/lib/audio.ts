/** The one <audio> element for the whole app. */
export const audio: HTMLAudioElement | null = typeof Audio === "undefined" ? null : new Audio();
if (audio) {
  audio.preload = "auto";
  audio.crossOrigin = "anonymous";
}

export function seek(sec: number) {
  if (!audio || !Number.isFinite(sec)) return;
  audio.currentTime = Math.max(0, sec);
}
