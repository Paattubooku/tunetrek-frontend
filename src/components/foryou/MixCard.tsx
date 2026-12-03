import { useQueryClient } from "@tanstack/react-query";
import { PauseIcon, PlayIcon } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Artwork } from "@/components/media/Artwork";
import { type MixSummary, mixQuery } from "@/lib/api/queries";
import { mixAccent } from "@/lib/mix";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/stores/player";

/** Mix artwork: a 2×2 collage of its songs with the mix name set on it. */
export function MixCover({ mix, className, titleClass }: { mix: Pick<MixSummary, "id" | "kind" | "title" | "covers" | "image">; className?: string; titleClass?: string }) {
  const accent = mixAccent(mix);
  const four = mix.covers.length >= 4;
  return (
    <div className={cn("relative isolate aspect-square overflow-hidden rounded-xl bg-muted", className)}>
      {four ? (
        <div className="grid size-full grid-cols-2 grid-rows-2">
          {mix.covers.slice(0, 4).map((c, i) => (
            <Artwork key={i} image={c} size="medium" rounded="rounded-none" className="size-full" />
          ))}
        </div>
      ) : (
        <Artwork image={mix.image} rounded="rounded-none" className="size-full" />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-transparent" />
      <span className="absolute top-0 left-0 h-full w-1.5" style={{ background: accent }} />
      <p className={cn("absolute right-3 bottom-2.5 left-4 font-display text-lg leading-tight font-extrabold text-white drop-shadow sm:text-xl", titleClass)}>{mix.title}</p>
    </div>
  );
}

export function MixCard({ mix }: { mix: MixSummary }) {
  const qc = useQueryClient();
  const active = usePlayer((s) => s.source?.kind === "mix" && s.source.id === mix.id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const play = async () => {
    const p = usePlayer.getState();
    if (active) return p.toggle();
    try {
      const m = await qc.fetchQuery(mixQuery(mix.id));
      if (m.songs.length) p.playList(m.songs, 0, { kind: "mix", id: m.id, title: m.title });
    } catch {
      toast.error("Couldn't load this mix");
    }
  };
  return (
    <Link to={`/mix/${mix.id}`} className="group block min-w-0" aria-label={`${mix.title}: ${mix.subtitle}`}>
      <div className="relative">
        <MixCover mix={mix} className="shadow-lg shadow-black/20 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-black/30" />
        <motion.button
          type="button"
          aria-label={playing ? `Pause ${mix.title}` : `Play ${mix.title}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void play();
          }}
          whileTap={{ scale: 0.9 }}
          className={cn(
            "absolute top-2 right-2 grid size-11 -translate-y-1 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl shadow-black/40 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:scale-105 focus-visible:translate-y-0 focus-visible:opacity-100 max-md:translate-y-0 max-md:opacity-100",
            active && "translate-y-0 opacity-100",
          )}
        >
          {playing ? <PauseIcon className="size-5 fill-current" /> : <PlayIcon className="ml-0.5 size-5 fill-current" />}
        </motion.button>
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm text-muted-foreground">{mix.subtitle}</p>
    </Link>
  );
}
