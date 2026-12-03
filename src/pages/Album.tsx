import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { ActionBar } from "@/components/media/ActionBar";
import { CollectionHeader, Dot } from "@/components/media/CollectionHeader";
import { Shelf } from "@/components/media/Shelf";
import { TrackList, TrackListSkeleton } from "@/components/media/TrackList";
import { Skeleton } from "@/components/ui/skeleton";
import { albumQuery, relatedQuery } from "@/lib/api/queries";
import { totalDuration } from "@/lib/utils";
import { ErrorState } from "./_shared";

export default function AlbumPage() {
  const { id = "" } = useParams();
  const q = useQuery(albumQuery(id));
  const related = useQuery({ ...relatedQuery("albums", id), enabled: q.isSuccess });
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <HeaderSkeleton />;
  const a = q.data;
  const songs = a.songs ?? [];
  return (
    <div>
      <CollectionHeader
        image={a.image}
        kind="Album"
        title={a.title}
        meta={
          <>
            <span>
              {a.artists.slice(0, 3).map((x, i) => (
                <span key={x.id}>
                  {i > 0 && ", "}
                  <Link to={`/artist/${x.id}`} className="font-semibold hover:underline">
                    {x.name}
                  </Link>
                </span>
              ))}
            </span>
            {a.year && (
              <>
                <Dot /> {a.year}
              </>
            )}
            <Dot /> {songs.length} songs, {totalDuration(songs.map((s) => s.durationSec))}
          </>
        }
      />
      <ActionBar songs={songs} source={{ kind: "album", id: a.id, title: a.title }} likeItem={a} shareTitle={a.title} sharePath={`/album/${a.id}`} />
      <TrackList songs={songs} source={{ kind: "album", id: a.id, title: a.title }} showArt={false} showPlays />
      <div className="-mx-3 mt-12 flex flex-col gap-10">
        {related.data?.sections.map((s) => (
          <Shelf key={s.key} title={s.title} items={s.items} />
        ))}
      </div>
    </div>
  );
}

export function HeaderSkeleton({ round }: { round?: boolean }) {
  return (
    <div className="pt-6">
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-end">
        <Skeleton className={round ? "size-56 rounded-full" : "size-56 rounded-2xl"} />
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <div className="mt-10">
        <TrackListSkeleton />
      </div>
    </div>
  );
}
