import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckIcon,
  DownloadIcon,
  InfinityIcon,
  LanguagesIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  SparklesIcon,
  SunIcon,
  WavesIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  AutoplaySwitch,
  Recommendations,
} from "@/components/foryou/RecommendationSettings";
import { prefsQuery, savePrefs } from "@/lib/api/queries";
import { cn } from "@/lib/utils";
import { useSignedIn } from "@/stores/auth";
import { LANGUAGES, type Quality, type Theme, usePrefs } from "@/stores/prefs";
import { ChangePassword } from "./auth/ChangePassword";
import { RevealText } from "@/components/motion/RevealText";
import { AppleMusicImport } from "@/components/settings/AppleMusicImport";

export default function Settings() {
  const p = usePrefs();
  const signedIn = useSignedIn();
  const server = useQuery({ ...prefsQuery, enabled: signedIn });
  const qc = useQueryClient();
  // Saved on the account (loaded app-wide by useSyncLanguages); mixes rebuild in the new languages.
  const save = useMutation({
    mutationFn: savePrefs,
    onError: () => toast.error("Couldn't sync your languages"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prefsQuery.queryKey });
      void qc.invalidateQueries({ queryKey: ["me", "for-you"] });
      void qc.invalidateQueries({ queryKey: ["me", "mix"] });
    },
  });

  const toggleLang = (l: string) => {
    const next = p.languages.includes(l)
      ? p.languages.filter((x) => x !== l)
      : [...p.languages, l];
    if (next.length > 5) return toast.info("Pick up to 5 languages");
    p.setLanguages(next);
    if (signedIn)
      save.mutate({
        languages: next,
        city: server.data?.city ?? null,
        state: server.data?.state ?? null,
      });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <RevealText
        as="h1"
        onLoad
        text="Settings"
        className="mb-8 font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
      />
      <div className="flex flex-col gap-6">
        <Panel
          icon={<LanguagesIcon />}
          title="Music languages"
          desc={`Used everywhere: Home, Search, Radio and your mixes. Up to 5.${signedIn ? " Saved to your account." : ""}`}
        >
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => {
              const on = p.languages.includes(l);
              return (
                <motion.button
                  key={l}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  aria-pressed={on}
                  onClick={() => toggleLang(l)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium capitalize transition-colors",
                    on
                      ? "border-transparent bg-primary text-primary-foreground"
                      : "hover:bg-accent",
                  )}
                >
                  {on && <CheckIcon className="size-3.5" />} {l}
                </motion.button>
              );
            })}
          </div>
        </Panel>

        <Panel
          icon={<WavesIcon />}
          title="Streaming quality"
          desc="Higher quality uses more data. Falls back automatically if a stream isn't available."
        >
          <Segmented<Quality>
            value={p.quality}
            onChange={p.setQuality}
            options={[
              ["96", "Data saver", "96 kbps"],
              ["160", "Normal", "160 kbps"],
              ["320", "High", "320 kbps"],
            ]}
          />
        </Panel>

        <Panel icon={<InfinityIcon />} title="Playback">
          <AutoplaySwitch />
        </Panel>

        {signedIn && (
          <Panel
            icon={<SparklesIcon />}
            title="Recommendations"
            desc="Your mixes learn from what you play to the end, skip and like."
          >
            <Recommendations />
          </Panel>
        )}

        <Panel icon={<PaletteIcon />} title="Appearance">
          <Segmented<Theme>
            value={p.theme}
            onChange={p.setTheme}
            options={[
              ["dark", "Dark", <MoonIcon key="d" className="size-4" />],
              ["light", "Light", <SunIcon key="l" className="size-4" />],
              ["system", "System", <MonitorIcon key="s" className="size-4" />],
            ]}
          />
        </Panel>

        {signedIn && (
          <Panel
            icon={<DownloadIcon />}
            title="Import from Apple Music"
            desc="Bring your library, Favourite Songs and playlists over with an iPhone Shortcut. Songs are matched to the TuneTrek catalogue; ones it can't find are listed."
          >
            <AppleMusicImport />
          </Panel>
        )}

        {signedIn && <ChangePassword />}

        <p className="text-center text-xs text-muted-foreground">
          TuneTrek v2 · Music catalogue via the TuneTrek API
        </p>
      </div>
    </div>
  );
}

export function Panel({
  icon,
  title,
  desc,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  desc?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border bg-card/60 p-5 sm:p-6"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary [&_svg]:size-5">
          {icon}
        </span>
        <div>
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {desc && <p className="text-sm text-muted-foreground">{desc}</p>}
        </div>
      </div>
      {children}
    </motion.section>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: [T, string, React.ReactNode][];
}) {
  return (
    <div
      className="grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1"
      role="radiogroup"
    >
      {options.map(([v, label, extra]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className="relative rounded-xl px-3 py-2.5 text-sm font-semibold"
        >
          {value === v && (
            <motion.span
              layoutId={`seg-${options.map((o) => o[0]).join()}`}
              className="absolute inset-0 rounded-xl bg-background shadow-md"
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
            />
          )}
          <span
            className={cn(
              "relative flex flex-col items-center gap-0.5 sm:flex-row sm:justify-center sm:gap-2",
              value !== v && "text-muted-foreground",
            )}
          >
            {typeof extra === "string" ? (
              <>
                {label}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {extra}
                </span>
              </>
            ) : (
              <>
                {extra} {label}
              </>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
