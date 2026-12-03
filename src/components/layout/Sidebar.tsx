import { HeartIcon, ListMusicIcon, PlusIcon } from "lucide-react";
import { motion } from "motion/react";
import { Link, NavLink, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { myPlaylistsQuery, useSignedInQuery } from "@/lib/api/queries";
import { cn } from "@/lib/utils";
import { useSignedIn } from "@/stores/auth";
import { useUI } from "@/stores/ui";
import { Logo } from "./Logo";
import { NAV } from "./nav";

/** Desktop sidebar: icon rail on md, full panel on lg+. */
export function Sidebar() {
  const signedIn = useSignedIn();
  const playlists = useSignedInQuery(myPlaylistsQuery);
  const openNew = useUI((u) => u.openNewPlaylist);
  const nav = useNavigate();
  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col gap-2 border-r bg-background/60 p-3 pb-26 md:flex lg:w-64">
      <div className="px-2 py-3">
        <Logo className="lg:hidden" compact />
        <Logo className="max-lg:hidden" />
      </div>
      <nav className="flex flex-col gap-1" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="relative">
            {({ isActive }) => (
              <span className={cn("relative z-10 flex items-center gap-4 rounded-xl px-3 py-2.5 font-semibold transition-colors max-lg:justify-center", isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-xl bg-foreground/8" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <Icon className={cn("size-5", isActive && "text-primary")} />
                <span className="max-lg:hidden">{label}</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 flex min-h-0 flex-1 flex-col rounded-2xl bg-foreground/[0.03] p-2">
        <div className="flex items-center justify-between px-2 py-1.5 max-lg:justify-center">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase max-lg:hidden">Your playlists</p>
          <Tip label="New playlist" side="right">
            <Button variant="ghost" size="icon-sm" aria-label="New playlist" onClick={() => (signedIn ? openNew() : nav("/login"))}>
              <PlusIcon />
            </Button>
          </Tip>
        </div>
        <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto scrollbar-none">
          <SideItem to="/library?tab=songs" label="Liked songs" icon={<span className="grid size-9 place-items-center rounded-lg bg-linear-to-br from-primary to-brand-2"><HeartIcon className="size-4 fill-white text-white" /></span>} />
          {playlists.data?.map((p) => (
            <SideItem key={p.id} to={`/library/playlists/${p.id}`} label={p.name} icon={<span className="grid size-9 place-items-center rounded-lg bg-secondary"><ListMusicIcon className="size-4 text-muted-foreground" /></span>} />
          ))}
          {!signedIn && (
            <div className="mt-2 rounded-xl bg-primary/10 p-3 text-sm max-lg:hidden">
              <p className="font-semibold">Build your library</p>
              <p className="mt-1 text-muted-foreground">Log in to save songs and make playlists.</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/login">Log in</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

function SideItem({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  return (
    <Tip label={label} side="right">
      <div>
      <NavLink to={to} className={({ isActive }) => cn("flex items-center gap-3 rounded-xl p-1.5 text-sm font-medium transition-colors hover:bg-foreground/5 max-lg:justify-center", isActive && "bg-foreground/8")}>
        {icon}
        <span className="truncate max-lg:hidden">{label}</span>
      </NavLink>
      </div>
    </Tip>
  );
}
