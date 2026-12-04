import { ChevronLeftIcon, ChevronRightIcon, LogInIcon, LogOutIcon, MonitorIcon, MoonIcon, SearchIcon, SettingsIcon, SunIcon, UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/api/queries";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { type Theme, usePrefs } from "@/stores/prefs";
import { useUI } from "@/stores/ui";
import { Logo } from "./Logo";

/** Sticky top bar that turns glassy once you scroll. */
export function TopBar() {
  const nav = useNavigate();
  const user = useAuth((a) => a.user);
  const username = useAuth((a) => a.username);
  const theme = usePrefs((p) => p.theme);
  const setTheme = usePrefs((p) => p.setTheme);
  const openSearch = useUI((u) => u.setSearchOpen);
  const [scrolled, setScrolled] = useState(false);
  const onSearchPage = useLocation().pathname === "/search";
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const ThemeIcon = theme === "light" ? SunIcon : theme === "dark" ? MoonIcon : MonitorIcon;
  const nextTheme: Record<Theme, Theme> = { dark: "light", light: "system", system: "dark" };

  return (
    <header className={cn("sticky top-0 z-30 flex h-16 items-center gap-2 px-4 transition-[background,box-shadow] duration-300 sm:px-6 lg:px-8", scrolled && "bg-background/70 shadow-[0_1px_0_var(--glass-line)] backdrop-blur-xl")}>
      <Logo compact className="md:hidden" />
      <div className="hidden items-center gap-1 md:flex">
        <Button variant="secondary" size="icon-sm" aria-label="Go back" onClick={() => nav(-1)}>
          <ChevronLeftIcon />
        </Button>
        <Button variant="secondary" size="icon-sm" aria-label="Go forward" onClick={() => nav(1)}>
          <ChevronRightIcon />
        </Button>
      </div>
      {/* Phones search from the bottom tab bar, so the top bar keeps only the logo and account. */}
      <div aria-hidden className="flex-1 md:hidden" />
      <button
        type="button"
        onClick={() => openSearch(true)}
        style={onSearchPage ? { visibility: "hidden" } : undefined}
        className="mx-auto hidden h-10 w-full max-w-md items-center gap-3 rounded-full border bg-secondary/60 px-4 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground md:flex"
      >
        <SearchIcon className="size-4" />
        <span className="flex-1 truncate text-left">
          <span className="sm:hidden">Search</span>
          <span className="max-sm:hidden">Songs, albums, artists…</span>
        </span>
        <kbd className="hidden rounded-md border bg-background px-1.5 py-0.5 font-sans text-[10px] sm:inline">⌘K</kbd>
      </button>
      <Button variant="ghost" size="icon-sm" aria-label={`Theme: ${theme}`} onClick={() => setTheme(nextTheme[theme])} className="max-sm:hidden">
        <ThemeIcon />
      </Button>
      {user ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="Account" className="bg-brand shadow-glow grid size-10 shrink-0 place-items-center rounded-full font-display text-base font-bold text-white uppercase ring-2 ring-white/15 transition hover:scale-105">
              {(username ?? user.email ?? "?").slice(0, 1)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="truncate text-foreground">{username ?? user.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => nav("/library")}>
              <UserIcon /> Your library
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => nav("/settings")}>
              <SettingsIcon /> Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={async () => {
                await logout();
                toast.success("Logged out");
                nav("/");
              }}
            >
              <LogOutIcon /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          <Button asChild variant="ghost" size="icon" className="sm:hidden" aria-label="Settings">
            <Link to="/settings">
              <SettingsIcon />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="max-sm:hidden">
            <Link to="/register">Sign up</Link>
          </Button>
          <Button asChild className="h-9 px-4">
            <Link to="/login">
              <LogInIcon /> Log in
            </Link>
          </Button>
        </div>
      )}
    </header>
  );
}
