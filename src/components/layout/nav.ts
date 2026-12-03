import { HomeIcon, LibraryIcon, RadioIcon, SearchIcon } from "lucide-react";

export const NAV = [
  { to: "/", label: "Home", icon: HomeIcon, end: true },
  { to: "/search", label: "Search", icon: SearchIcon, end: false },
  { to: "/radio", label: "Radio", icon: RadioIcon, end: false },
  { to: "/library", label: "Library", icon: LibraryIcon, end: false },
] as const;
