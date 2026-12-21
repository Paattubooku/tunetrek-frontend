import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, HistoryIcon, Loader2Icon, PlayIcon, TrendingUpIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Artwork } from "@/components/media/Artwork";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useBlurOnTouchOutside } from "@/hooks/use-blur-on-touch-outside";
import { useDebounced } from "@/hooks/use-debounce";
import { cardHref, usePlayCard } from "@/hooks/use-play";
import { searchQuery, topSearchesQuery, useLanguages } from "@/lib/api/queries";
import { type Card, cardSubtitle, cardTitle } from "@/lib/api/types";
import { pushRecentSearch, recentSearches } from "@/lib/recent-searches";
import { useUI } from "@/stores/ui";

/** ⌘K command palette: instant search with keyboard navigation. Songs play on Enter, the rest open. */
export function SearchPalette() {
  const open = useUI((u) => u.searchOpen);
  const setOpen = useUI((u) => u.setSearchOpen);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useBlurOnTouchOutside(inputRef, boxRef);
  const dq = useDebounced(q.trim(), 200);
  const nav = useNavigate();
  const play = usePlayCard();
  const res = useQuery({ ...searchQuery(dq), enabled: open && dq.length > 1, placeholderData: (p) => p });
  const languages = useLanguages();
  const top = useQuery({ ...topSearchesQuery(languages), enabled: open });
  const recent = open ? recentSearches() : [];

  const close = () => {
    setOpen(false);
    setTimeout(() => setQ(""), 200);
  };
  const go = (c: Card) => {
    pushRecentSearch(dq);
    const href = cardHref(c);
    if (c.type === "song" || !href) void play(c);
    else nav(href);
    close();
  };
  const all = (term: string) => {
    pushRecentSearch(term);
    nav(`/search?q=${encodeURIComponent(term)}`);
    close();
  };
  const groups: [string, Card[]][] = res.data
    ? [
        ["Top result", res.data.top.slice(0, 2)],
        ["Songs", res.data.songs.slice(0, 5)],
        ["Artists", res.data.artists.slice(0, 3)],
        ["Albums", res.data.albums.slice(0, 3)],
        ["Playlists", res.data.playlists.slice(0, 3)],
      ]
    : [];

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[10vh] left-1/2 z-[80] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-4 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
          <Command shouldFilter={false} loop>
            <div ref={boxRef} className="relative">
              <CommandInput ref={inputRef} value={q} onValueChange={setQ} placeholder="What do you want to listen to?" autoFocus />
              {res.isFetching && <Loader2Icon className="absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
            </div>
            <CommandList>
              {dq.length < 2 ? (
                <>
                  {!!recent.length && (
                    <CommandGroup heading="Recent searches">
                      {recent.map((r) => (
                        <CommandItem key={r} value={`recent-${r}`} onSelect={() => setQ(r)}>
                          <HistoryIcon className="size-4 text-muted-foreground" /> {r}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  <CommandGroup heading="Trending searches">
                    {top.data?.items.slice(0, 8).map((c) => (
                      <CommandItem key={c.id} value={`top-${c.id}`} onSelect={() => go(c)}>
                        <TrendingUpIcon className="size-4 text-primary" />
                        <span className="truncate">{cardTitle(c)}</span>
                        <span className="ml-auto text-xs text-muted-foreground capitalize">{c.type}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              ) : (
                <>
                  {!res.isFetching && res.data && <CommandEmpty>No results for “{dq}”.</CommandEmpty>}
                  {groups.map(([heading, items]) =>
                    items.length ? (
                      <CommandGroup key={heading} heading={heading}>
                        {items.map((c) => (
                          <CommandItem key={`${heading}-${c.type}-${c.id}`} value={`${heading}-${c.type}-${c.id}`} onSelect={() => go(c)} className="group">
                            <Artwork image={c.image} size="small" rounded={c.type === "artist" ? "rounded-full" : "rounded-lg"} className="size-10" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">{cardTitle(c)}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                <span className="capitalize">{c.type}</span>
                                {(() => {
                                  const sub = cardSubtitle(c);
                                  return sub && sub.toLowerCase() !== c.type && sub !== cardTitle(c) ? ` · ${sub}` : "";
                                })()}
                              </p>
                            </div>
                            {c.type === "song" ? <PlayIcon className="size-4 opacity-0 group-data-[selected=true]:opacity-100" /> : <ArrowRightIcon className="size-4 opacity-0 group-data-[selected=true]:opacity-100" />}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    ) : null,
                  )}
                  <CommandGroup>
                    <CommandItem value="all-results" onSelect={() => all(dq)}>
                      <ArrowRightIcon className="size-4 text-primary" /> See all results for “{dq}”
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
            <div className="flex items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground max-sm:hidden">
              <span>
                <kbd className="rounded border px-1">↑↓</kbd> navigate
              </span>
              <span>
                <kbd className="rounded border px-1">↵</kbd> play / open
              </span>
              <span>
                <kbd className="rounded border px-1">esc</kbd> close
              </span>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
