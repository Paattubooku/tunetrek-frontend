import { useQuery } from "@tanstack/react-query";
import { PauseIcon, PlayIcon, RadioIcon } from "lucide-react";
import { motion } from "motion/react";
import { Link, useParams } from "react-router";
import { CollectionHeader, Dot } from "@/components/media/CollectionHeader";
import { LikeButton } from "@/components/media/LikeButton";
import { Shelf } from "@/components/media/Shelf";
import { SongMenu } from "@/components/media/SongMenu";
import { TrackList } from "@/components/media/TrackList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { songRadio } from "@/hooks/use-play";
import { relatedQuery, songQuery, suggestionsQuery } from "@/lib/api/queries";
import { formatCount, formatDuration } from "@/lib/utils";
import { usePlayer } from "@/stores/player";
import { ErrorState, SectionTitle } from "./_shared";
import { HeaderSkeleton } from "./Album";

export default function SongPage() {
  const { id = "" } = useParams();
  const q = useQuery(songQuery(id));
  const related = useQuery({ ...relatedQuery("songs", id), enabled: !!q.data });
  const sugg = useQuery({ ...suggestionsQuery(id), enabled: !!q.data });
  const active = usePlayer((s) => s.queue[s.index]?.id === id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  if (q.data === null) return <ErrorState title="Song not found" />;
  if (!q.data) return <HeaderSkeleton />;
  const s = q.data;
  const play = () => {
    const p = usePlayer.getState();
    if (active) return p.toggle();
    p.playList([s, ...(sugg.data ?? []).filter((x) => x.id !== s.id)], 0, { kind: "song", id: s.id, title: s.title });
  };
  return (
    <div>
      <CollectionHeader
        image={s.image}
        kind="Song"
        title={s.title}
        meta={
          <>
            <span>
              {s.artists.slice(0, 3).map((x, i) => (
                <span key={x.id + i}>
                  {i > 0 && ", "}
                  <Link to={`/artist/${x.id}`} className="font-semibold hover:underline">
                    {x.name}
                  </Link>
                </span>
              ))}
            </span>
            {s.album && (
              <>
                <Dot />
                <Link to={`/album/${s.album.id}`} className="hover:underline">
                  {s.album.name}
                </Link>
              </>
            )}
            {s.year && (
              <>
                <Dot /> {s.year}
              </>
            )}
            <Dot /> {formatDuration(s.durationSec)}
            {!!s.playCount && (
              <>
                <Dot /> {formatCount(s.playCount)} plays
              </>
            )}
            {s.explicit && <Badge className="ml-1">Explicit</Badge>}
          </>
        }
      />
      <div className="flex items-center justify-center gap-3 py-5">
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }}>
          <Button size="icon-lg" variant="gradient" className="size-16 rounded-full shadow-glow-lg" aria-label={playing ? "Pause" : "Play"} onClick={play}>
            {playing ? <PauseIcon className="size-6 fill-current" /> : <PlayIcon className="ml-0.5 size-6 fill-current" />}
          </Button>
        </motion.div>
        <Button variant="secondary" className="h-12 rounded-full px-5" onClick={() => void songRadio(s)}>
          <RadioIcon /> Song radio
        </Button>
        <span className="glass grid size-12 place-items-center rounded-full">
          <LikeButton item={s} size="size-6" />
        </span>
        <span className="glass grid size-12 place-items-center rounded-full">
          <SongMenu song={s} />
        </span>
      </div>
      {s.label && <p className="px-1 text-xs text-muted-foreground">℗ {s.label}</p>}
      {!!sugg.data?.length && (
        <section className="mt-8 sm:mt-10">
          <SectionTitle>Up next for this song</SectionTitle>
          <TrackList songs={sugg.data.slice(0, 10)} source={{ kind: "song", id: s.id, title: s.title }} showAlbum />
        </section>
      )}
      <div className="page-stack mt-8 sm:mt-10">
        {related.data?.sections.map((x) => (
          <Shelf key={x.key} title={x.title} items={x.items} />
        ))}
      </div>
    </div>
  );
}
