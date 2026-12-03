import { create } from "zustand";
import { onSession, readSession } from "@/lib/api/session";

type User = { id: string; email?: string };
type Auth = { user: User | null; username: string | null; setUsername: (u: string | null) => void };

export const useAuth = create<Auth>((set) => ({
  user: readSession()?.user ?? null,
  username: localStorage.getItem("tunetrek.username"),
  setUsername: (username) => {
    if (username) localStorage.setItem("tunetrek.username", username);
    else localStorage.removeItem("tunetrek.username");
    set({ username });
  },
}));

onSession((s) => {
  useAuth.setState({ user: s?.user?.id ? s.user : null });
  if (!s) useAuth.getState().setUsername(null);
});

export const useSignedIn = () => useAuth((a) => !!a.user);
