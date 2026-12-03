import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { ActionBar } from "@/components/media/ActionBar";
import { CollectionHeader, Dot } from "@/components/media/CollectionHeader";
import { Shelf } from "@/components/media/Shelf";
import { TrackList } from "@/components/media/TrackList";
import { playlistQuery, relatedQuery, useLanguages } from "@/lib/api/queries";
import { formatCount } from "@/lib/utils";
import { ErrorState, LoadMore } from "./_shared";
import { HeaderSkeleton } from "./Album";

export default function PlaylistPage() {
  const { id = "" } = useParams();
  const languages = useLanguages();
  const q = useInfiniteQuery(playlistQuery(id));
  const related = useQuery({ ...relatedQuery("playlists", id, languages), enabled: q.isSuccess });
  if (q.isError) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  const first = q.data?.pages[0];
  if (!q.data || !first) return <HeaderSkeleton />;
  const p = first.playlist;
  const songs = q.data.pages.flatMap((x) => x.playlist.songs ?? []);
  const total = first.total ?? p.songCount ?? songs.length;
  const source = { kind: "playlist" as const, id: p.id, title: p.title };
  return (
    <div>
      <CollectionHeader
        image={p.image}
        kind="Playlist"
        title={p.title}
        description={p.subtitle}
        meta={
          <>
            {!!p.followers && (
              <>
                <span className="font-semibold">{formatCount(p.followers)} followers</span>
                <Dot />
              </>
            )}
            <span>{total} songs</span>
          </>
        }
      />
      <ActionBar songs={songs} source={source} likeItem={p} shareTitle={p.title} sharePath={`/playlist/${p.id}`} />
      <TrackList songs={songs} source={source} showAlbum />
      <LoadMore onVisible={() => void q.fetchNextPage()} loading={q.isFetchingNextPage} done={!q.hasNextPage} />
      <div className="-mx-3 mt-12 flex flex-col gap-10">
        {related.data?.sections.map((s) => (
          <Shelf key={s.key} title={s.title} items={s.items} />
        ))}
      </div>
    </div>
  );
}
