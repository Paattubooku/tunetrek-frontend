# TuneTrek — web app (v2)

A music player for the TuneTrek API v2. It is built with React 19, Vite 8, Tailwind v4, Radix and Motion.

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| Build | Vite 8, TypeScript (strict) | Fast dev server and Rolldown builds; route-level code splitting |
| Styling | Tailwind CSS v4, `tw-animate-css` | CSS-first tokens (oklch), dark/light/system themes |
| Components | shadcn-style primitives on `radix-ui`, `vaul`, `cmdk`, `embla-carousel` | Accessible, unstyled building blocks we own in `src/components/ui` |
| Motion | `motion` (Motion for React) | Shared-layout mini to full-screen player, page transitions, springs; respects Reduce Motion |
| Server state | TanStack Query v5 | Caching, infinite lists, optimistic favourites |
| Client state | Zustand 5 (+ persist) | Player queue and preferences survive reloads |
| Routing | React Router 7 | Lazy-loaded pages |
| Colour | Color Thief | Dominant artwork colour tints heroes and the player |
| Types | `openapi-typescript` | Generated from the API's `/openapi.json` (`npm run api:types`) |

## Features

- **Home:** greeting, language chips, an auto-rotating trending spotlight, quick picks and "Jump back in", a city shelf and every home section as swipeable shelves.
- **Search:** a ⌘K command palette and a full search page with All/Songs/Artists/Albums/Playlists tabs, infinite scroll, recent searches and trending searches.
- **Album, playlist, artist and song pages:** artwork-tinted parallax heroes, play and shuffle, related shelves, artist songs and albums with sorting.
- **Player:**
  - One `<audio>` element plays decrypted streams from `/v1/stream`. It uses your chosen quality and falls back to the others.
  - The next 10 tracks are prefetched.
  - Radio auto-continues.
  - Media Session gives lock-screen controls.
  - Keyboard shortcuts.
  - The mini player expands into a full-screen player with a shared-element animation; drag down to close.
  - Drag-to-reorder queue.
- **Radio:** featured stations, artist stations, and song radio from any track menu.
- **Library** (signed in): your playlists (create, rename, delete, reorder, remove), liked songs, saved albums, artists and playlists, and recently played.
- **Auth:** log in with username or email, register with a live username check and a password-strength meter, forgot and reset password, change password.
- **Settings:** languages (synced to your account), streaming quality, theme, and a shortcut sheet.

## Develop

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck && npm run lint && npm test && npm run build
```

`VITE_API_URL` overrides the API base; it defaults to production. See `.env.example`.
