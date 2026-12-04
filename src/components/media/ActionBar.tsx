import { PauseIcon, PlayIcon, Share2Icon, ShuffleIcon } from "lucide-react";
import { motion } from "motion/react";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import type { Card, Song } from "@/lib/api/types";
import { type QueueSource, usePlayer } from "@/stores/player";
import { LikeButton } from "./LikeButton";
import { share } from "@/lib/share";

/** Play / shuffle / like / share row under collection headers. */
export function ActionBar({ songs, source, likeItem, shareTitle, sharePath, children }: { songs: Song[]; source: QueueSource; likeItem?: Card; shareTitle?: string; sharePath?: string; children?: React.ReactNode }) {
  const active = usePlayer((s) => !!s.source && s.source.id === source.id && s.source.kind === source.kind);
  const isPlaying = usePlayer((s) => s.isPlaying) && active;
  const play = () => {
    const p = usePlayer.getState();
    if (active) return p.toggle();
    if (p.shuffle) p.toggleShuffle();
    p.playList(songs, 0, source);
  };
  const shuffle = () => {
    const p = usePlayer.getState();
    if (!songs.length) return;
    if (!p.shuffle) p.toggleShuffle();
    p.playList(songs, Math.floor(Math.random() * songs.length), source);
  };
  return (
    <div className="flex items-center justify-center gap-2.5 py-5 md:justify-start">
      <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
        <Button size="lg" aria-label={isPlaying ? "Pause" : "Play all"} onClick={play} disabled={!songs.length} className="h-13 px-7 text-base">
          {isPlaying ? <PauseIcon className="size-5 fill-current" /> : <PlayIcon className="size-5 fill-current" />}
          {isPlaying ? "Pause" : "Play All"}
        </Button>
      </motion.div>
      <Tip label="Shuffle play">
        <Button variant="secondary" size="icon" className="size-12" aria-label="Shuffle play" onClick={shuffle} disabled={!songs.length}>
          <ShuffleIcon className="size-5" />
        </Button>
      </Tip>
      {likeItem && (
        <span className="glass grid size-12 place-items-center rounded-full">
          <LikeButton item={likeItem} size="size-5" />
        </span>
      )}
      {shareTitle && sharePath && (
        <Tip label="Share">
          <Button variant="secondary" size="icon" className="size-12" aria-label="Share" onClick={() => void share(shareTitle, sharePath)}>
            <Share2Icon className="size-5" />
          </Button>
        </Tip>
      )}
      {children}
    </div>
  );
}
