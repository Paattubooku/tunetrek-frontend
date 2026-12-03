import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MicVocalIcon, MusicIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { allowInRecs, hiddenQuery } from "@/lib/api/queries";
import { usePrefs } from "@/stores/prefs";

/** Autoplay toggle and the list of songs/artists hidden with "Not for me". */
export function Recommendations() {
  const autoplay = usePrefs((p) => p.autoplay);
  const setAutoplay = usePrefs((p) => p.setAutoplay);
  const qc = useQueryClient();
  const hidden = useQuery(hiddenQuery);
  const allow = async (type: "song" | "artist", id: string) => {
    try {
      await allowInRecs(type, id);
      await qc.invalidateQueries({ queryKey: ["me"] });
    } catch {
      toast.error("Couldn't update your recommendations");
    }
  };
  const list = hidden.data ?? [];
  return (
    <div className="flex flex-col gap-5">
      <label className="flex items-center justify-between gap-4">
        <span>
          <span className="block text-sm font-semibold">Autoplay similar songs</span>
          <span className="block text-sm text-muted-foreground">When your queue ends, keep playing songs picked for you.</span>
        </span>
        <Switch checked={autoplay} onCheckedChange={setAutoplay} aria-label="Autoplay similar songs" />
      </label>
      <div>
        <p className="text-sm font-semibold">Hidden from recommendations</p>
        {!list.length ? (
          <p className="mt-1 text-sm text-muted-foreground">Nothing hidden. Use “Hide this song” in a mix to tune it.</p>
        ) : (
          <ul className="mt-2 flex flex-col divide-y rounded-2xl border">
            {list.map((h) => (
              <li key={`${h.type}:${h.id}`} className="flex items-center gap-3 px-3 py-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                  {h.type === "artist" ? <MicVocalIcon className="size-4" /> : <MusicIcon className="size-4" />}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{h.name ?? h.id}</span>
                <Button size="sm" variant="secondary" onClick={() => void allow(h.type, h.id)} aria-label={`Allow ${h.name ?? "this"} again`}>
                  Allow
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
