import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { prefsQuery, savePrefs } from "@/lib/api/queries";
import { useSignedIn } from "@/stores/auth";
import { usePrefs } from "@/stores/prefs";

/**
 * The languages chosen in Settings drive the whole app. When signed in they live on the
 * account: loaded as soon as the app opens, so every page and the recommendations agree.
 * Languages picked before signing in are kept and saved to an account that has none.
 */
export function useSyncLanguages() {
  const signedIn = useSignedIn();
  const server = useQuery({ ...prefsQuery, enabled: signedIn });
  const done = useRef(false);
  useEffect(() => {
    if (!signedIn) {
      done.current = false;
      return;
    }
    const d = server.data;
    if (!d || done.current) return;
    done.current = true;
    const local = usePrefs.getState().languages;
    if (d.languages.length) usePrefs.getState().setLanguages(d.languages);
    else if (local.length) void savePrefs({ languages: local, city: d.city, state: d.state }).catch(() => undefined);
  }, [signedIn, server.data]);
}
