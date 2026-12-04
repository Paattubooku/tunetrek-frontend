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
    <div className="flex items-center gap-3 py-5">
      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }}>
        <Button size="icon-lg" variant="gradient" aria-label={isPlaying ? "Pause" : "Play"} onClick={play} disabled={!songs.length} className="shadow-xl">
          {isPlaying ? <PauseIcon className="size-6 fill-current" /> : <PlayIcon className="ml-0.5 size-6 fill-current" />}
        </Button>
      </motion.div>
      <Tip label="Shuffle play">
        <Button variant="ghost" size="icon" aria-label="Shuffle play" onClick={shuffle} disabled={!songs.length}>
          <ShuffleIcon className="size-5" />
        </Button>
      </Tip>
      {likeItem && <LikeButton item={likeItem} size="size-6" />}
      {shareTitle && sharePath && (
        <Tip label="Share">
          <Button variant="ghost" size="icon" aria-label="Share" onClick={() => void share(shareTitle, sharePath)}>
            <Share2Icon className="size-5" />
          </Button>
        </Tip>
      )}
      {children}
    </div>
  );
}
