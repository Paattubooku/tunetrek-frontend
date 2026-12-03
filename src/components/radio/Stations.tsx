import { CompassIcon, HeartIcon, PauseIcon, PlayIcon, RadioIcon, SkipForwardIcon } from "lucide-react";
import { motion } from "motion/react";
import { useShallow } from "zustand/react/shallow";
import { Artwork } from "@/components/media/Artwork";
import { EqBars } from "@/components/media/EqBars";
import { playPersonal, playStation, replayStation } from "@/hooks/use-play";
import type { DirectoryStation, PersonalStation } from "@/lib/api/queries";
import { artistNames, type Image } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { current, usePlayer } from "@/stores/player";
import type { RecentStation } from "@/stores/recent-stations";

/** Is this station the one on air, and is it playing? */
function useOnAir(id: string) {
  const active = usePlayer((s) => s.source?.kind === "radio" && s.source.id === id && !!s.stationId);
  const playing = usePlayer((s) => s.isPlaying);
  return { active, playing: active && playing };
}

/** Tap a station: start it, or pause/resume it if it's already on air. */
function tap(id: string, start: () => unknown) {
  const p = usePlayer.getState();
  if (p.source?.kind === "radio" && p.source.id === id && p.stationId && p.queue.length) return p.toggle();
  void start();
}

export const stationRow =
  "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0";
const tile = "w-[40%] shrink-0 snap-start sm:w-[28%] md:w-[22%] lg:w-[17%] xl:w-[14.5%]";

function PlayBadge({ active, playing, className }: { active: boolean; playing: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-10 place-items-center rounded-full bg-white text-black shadow-lg shadow-black/30 transition-all duration-300",
        active ? "scale-100 opacity-100" : "scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100 max-md:scale-100 max-md:opacity-100",
        className,
      )}
    >
      {playing ? <PauseIcon className="size-4 fill-current" /> : <PlayIcon className="ml-0.5 size-4 fill-current" />}
    </span>
  );
}

/** A directory station: its own colour, its cover, and its name. */
export function StationTile({ station }: { station: DirectoryStation }) {
  const { active, playing } = useOnAir(station.id);
  const start = () =>
    playStation(
      station.kind === "artist"
        ? { type: "artist", name: station.name, lang: station.lang }
        : { type: "featured", name: station.name, lang: station.lang },
      { id: station.id, title: station.name, image: station.image, color: station.color },
    );
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={() => tap(station.id, start)}
      aria-label={playing ? `Pause ${station.name}` : `Play ${station.name} radio`}
      className={cn("group relative isolate block aspect-square overflow-hidden rounded-2xl text-left shadow-lg shadow-black/20", tile)}
      style={{ backgroundColor: station.color }}
    >
      <Artwork image={station.image} rounded="rounded-none" className="absolute inset-0 -z-10 size-full opacity-90 transition-transform duration-500 group-hover:scale-105" />
      <span
        className="absolute inset-0 -z-10"
        style={{ backgroundImage: `linear-gradient(to top, ${station.color}f2 0%, ${station.color}99 38%, transparent 72%)` }}
      />
      <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/45 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 h-1" style={{ backgroundColor: station.color }} />
      <span className="absolute top-2.5 right-2.5">
        {active ? (
          <span className="flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-1 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur">
            <EqBars playing={playing} className="[&>span]:bg-white" /> On air
          </span>
        ) : null}
      </span>
      <span className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2">
        <span className="min-w-0">
          <span className="line-clamp-2 font-display text-[15px] leading-tight font-extrabold break-words text-white drop-shadow sm:text-lg">{station.name}</span>
          <span className="mt-0.5 block text-[11px] font-medium text-white/70 capitalize">{station.lang}</span>
        </span>
        <PlayBadge active={active} playing={playing} className="size-8 shrink-0" />
      </span>
    </motion.button>
  );
}

/** A round artist station. */
export function ArtistStationTile({ id, name, image, lang }: { id: string; name: string; image: Image; lang?: string }) {
  const { active, playing } = useOnAir(id);
  const start = () => playStation({ type: "artist", name, ...(/^\d+$/.test(id.replace(/^artist:/, "")) ? { artistId: id.replace(/^artist:/, "") } : {}), ...(lang ? { lang } : {}) }, { id, title: name, image });
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={() => tap(id, start)}
      aria-label={playing ? `Pause ${name} radio` : `Play ${name} radio`}
      className="group flex w-28 shrink-0 snap-start flex-col items-center gap-2 text-center sm:w-32"
    >
      <span className={cn("relative block size-28 rounded-full p-1 transition sm:size-32", active ? "bg-linear-to-br from-primary to-brand-2" : "bg-transparent")}>
        <Artwork image={image} rounded="rounded-full" className="size-full shadow-lg shadow-black/30" />
        <span className="absolute right-1 bottom-1">
          <PlayBadge active={active} playing={playing} className="size-9" />
        </span>
      </span>
      <span className="line-clamp-1 text-sm font-semibold">{name}</span>
      <span className="-mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
        <RadioIcon className="size-3" /> Artist radio
      </span>
    </motion.button>
  );
}

const PERSONAL = {
  mine: { icon: HeartIcon, gradient: "from-primary via-fuchsia-600 to-brand-2" },
  discovery: { icon: CompassIcon, gradient: "from-emerald-500 via-teal-600 to-sky-600" },
} as const;

/** My Radio / Discovery Radio: a collage of the songs it starts from. */
export function PersonalStationCard({ station }: { station: PersonalStation }) {
  const id = `radio:${station.id}`;
  const { active, playing } = useOnAir(id);
  const look = PERSONAL[station.id];
  const Icon = look.icon;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={() => tap(id, () => playPersonal(station.id, { id, title: station.title, ...(station.covers[0] ? { image: station.covers[0] } : {}) }))}
      aria-label={playing ? `Pause ${station.title}` : `Play ${station.title}`}
      className={cn("group relative isolate flex min-h-40 w-full overflow-hidden rounded-3xl bg-linear-to-br p-5 text-left text-white shadow-xl shadow-black/20 sm:min-h-44", look.gradient)}
    >
      <span className="absolute -right-6 -bottom-6 -z-10 grid w-40 rotate-6 grid-cols-2 gap-1.5 opacity-90 transition-transform duration-500 group-hover:rotate-3 sm:w-48">
        {station.covers.slice(0, 4).map((c, i) => (
          <Artwork key={i} image={c} size="medium" rounded="rounded-lg" className="aspect-square w-full shadow-lg shadow-black/30" />
        ))}
      </span>
      <span className="flex max-w-[60%] flex-col">
        <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-white/80 uppercase">
          <Icon className="size-4" /> {active ? "On air" : "Your station"}
        </span>
        <span className="mt-2 font-display text-2xl leading-tight font-black sm:text-3xl">{station.title}</span>
        <span className="mt-1 line-clamp-2 text-sm text-white/80">{station.subtitle}</span>
        <span className="mt-auto pt-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-black shadow-lg">
            {playing ? <PauseIcon className="size-4 fill-current" /> : <PlayIcon className="size-4 fill-current" />}
            {playing ? "Pause" : active ? "Resume" : "Play"}
          </span>
        </span>
      </span>
    </motion.button>
  );
}

/** A station played before, to jump back in. */
export function RecentStationChip({ station }: { station: RecentStation }) {
  const { active, playing } = useOnAir(station.id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={() => tap(station.id, () => replayStation(station))}
      aria-label={playing ? `Pause ${station.title}` : `Play ${station.title} again`}
      className="flex w-56 shrink-0 snap-start items-center gap-3 rounded-2xl bg-secondary/70 p-2 pr-4 text-left transition hover:bg-accent"
    >
      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl" style={station.color ? { backgroundColor: station.color } : undefined}>
        {station.image ? <Artwork image={station.image} size="medium" rounded="rounded-none" className="size-full" /> : <RadioIcon className="m-auto size-6" />}
        {active && (
          <span className="absolute inset-0 grid place-items-center bg-black/50">
            <EqBars playing={playing} className="[&>span]:bg-white" />
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className="line-clamp-1 text-sm font-semibold">{station.title}</span>
        <span className="line-clamp-1 text-xs text-muted-foreground">{active ? (playing ? "Playing now" : "Paused") : "Radio"}</span>
      </span>
    </motion.button>
  );
}

/** What's on air right now and the next few songs, with play/pause and skip. */
export function NowOnAir() {
  const title = usePlayer((s) => (s.source?.kind === "radio" && s.stationId ? s.source.title : null));
  const song = usePlayer((s) => current(s));
  const next = usePlayer(useShallow((s) => s.queue.slice(s.index + 1, s.index + 4)));
  const playing = usePlayer((s) => s.isPlaying);
  const openQueue = usePlayer((s) => s.setQueueOpen);
  if (!title || !song) return null;
  const p = usePlayer.getState;
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative isolate overflow-hidden rounded-3xl border bg-card p-4 sm:p-5"
      aria-label="Now on air"
    >
      <Artwork image={song.image} rounded="rounded-none" className="absolute inset-0 -z-20 size-full scale-125 opacity-40 blur-3xl" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-card via-card/80 to-card/40" />
      <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-primary uppercase">
        <EqBars playing={playing} /> On air · {title}
      </p>
      <div className="mt-3 flex items-center gap-4">
        <Artwork image={song.image} size="medium" className="size-20 shrink-0 shadow-xl shadow-black/30 sm:size-24" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 font-display text-lg font-bold sm:text-xl">{song.title}</p>
          <p className="line-clamp-1 text-sm text-muted-foreground">{artistNames(song, 3)}</p>
          <div className="mt-3 flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => p().toggle()}
              aria-label={playing ? "Pause" : "Play"}
              className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg"
            >
              {playing ? <PauseIcon className="size-5 fill-current" /> : <PlayIcon className="ml-0.5 size-5 fill-current" />}
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => p().next()}
              aria-label="Skip to the next song"
              className="grid size-11 place-items-center rounded-full bg-secondary text-foreground"
            >
              <SkipForwardIcon className="size-5 fill-current" />
            </motion.button>
          </div>
        </div>
      </div>
      {!!next.length && (
        <div className="mt-4 border-t pt-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Up next</p>
            <button type="button" onClick={() => openQueue(true)} className="text-xs font-semibold text-primary hover:underline" aria-label="Open the queue">
              See queue
            </button>
          </div>
          <ul className="space-y-1.5">
            {next.map((s) => (
              <li key={s.id} className="flex items-center gap-3">
                <Artwork image={s.image} size="small" className="size-9 shrink-0" />
                <span className="min-w-0">
                  <span className="line-clamp-1 text-sm font-medium">{s.title}</span>
                  <span className="line-clamp-1 text-xs text-muted-foreground">{artistNames(s, 2)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </motion.section>
  );
}
