import type { Song } from "@/lib/api/types";
import { usePlayer } from "@/stores/player";
import { Art3D } from "@/components/media/Art3D";

/** Now Playing cover: the looping 3D card, a little smaller while paused, spinning on song change. */
export function Cover3D({ song, glow, layoutId, className }: { song: Song; glow: string; layoutId?: string; className?: string }) {
  const playing = usePlayer((s) => s.isPlaying);
  return <Art3D image={song.image} flipKey={song.id} glow={glow} layoutId={layoutId} shrink={!playing} eager className={className} />;
}
