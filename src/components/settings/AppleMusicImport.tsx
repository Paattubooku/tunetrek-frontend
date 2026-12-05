import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, KeyRoundIcon, ListMusicIcon, Loader2Icon, PlayIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  deleteImport,
  deleteImportCode,
  type ImportJob,
  importCodeQuery,
  importStep,
  importsQuery,
  importUnmatchedQuery,
  newImportCode,
} from "@/lib/api/queries";
import { cn } from "@/lib/utils";

const KIND: Record<ImportJob["kind"], string> = {
  library: "Library",
  favourites: "Favourite Songs → Liked",
  playlist: "Playlist",
};

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "never";

/** Settings → Import from Apple Music: the Shortcut's code, the uploaded lists and the matching run. */
export function AppleMusicImport() {
  const qc = useQueryClient();
  const code = useQuery(importCodeQuery);
  const jobs = useQuery({
    ...importsQuery,
    // While the Shortcut may still be uploading, look for new lists now and then.
    refetchInterval: 15_000,
  });
  const [shown, setShown] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const stop = useRef(false);

  const make = useMutation({
    mutationFn: newImportCode,
    onSuccess: (r) => {
      setShown(r.code);
      void qc.invalidateQueries({ queryKey: importCodeQuery.queryKey });
    },
    onError: () => toast.error("Couldn't make an import code"),
  });
  const off = useMutation({
    mutationFn: deleteImportCode,
    onSuccess: () => {
      setShown(null);
      void qc.invalidateQueries({ queryKey: importCodeQuery.queryKey });
      toast.success("Import code turned off");
    },
  });
  const remove = useMutation({
    mutationFn: deleteImport,
    onSuccess: () => void qc.invalidateQueries({ queryKey: importsQuery.queryKey }),
  });

  const items = jobs.data?.items ?? [];
  const pending = items.filter((j) => j.status !== "done");

  // Work through every waiting list, a few songs per call, until the server says nothing is left.
  const run = async () => {
    setRunning(true);
    stop.current = false;
    let failures = 0;
    try {
      while (!stop.current) {
        try {
          const r = await importStep();
          failures = 0;
          if (!r.job) break;
          qc.setQueryData(importsQuery.queryKey, (old) =>
            old ? { items: old.items.map((j) => (j.id === r.job?.id ? r.job : j)) } : old,
          );
        } catch {
          if (++failures >= 3) {
            toast.error("Import paused: the music catalogue isn't answering. Try again in a minute.");
            break;
          }
          await new Promise((res) => setTimeout(res, 2000 * failures));
        }
      }
      if (!stop.current && failures < 3) toast.success("Import finished");
    } finally {
      setRunning(false);
      void qc.invalidateQueries({ queryKey: importsQuery.queryKey });
      void qc.invalidateQueries({ queryKey: ["me", "favorites"] });
      void qc.invalidateQueries({ queryKey: ["me", "playlists"] });
    }
  };

  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );

  const copy = async () => {
    if (!shown) return;
    try {
      await navigator.clipboard.writeText(shown);
      toast.success("Code copied. Paste it into the Shortcut.");
    } catch {
      toast.info("Select the code and copy it by hand");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <KeyRoundIcon className="size-4" /> Import code
        </div>
        {shown ? (
          <>
            <p className="mb-2 text-sm text-muted-foreground">
              Shown once. Paste it into the Shortcut's <b>Import code</b> text box. Anyone with it can add lists to your
              imports, so keep it private.
            </p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 select-all break-all rounded-xl bg-muted px-3 py-2 font-mono text-sm">
                {shown}
              </code>
              <button
                type="button"
                onClick={copy}
                aria-label="Copy import code"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              >
                <CopyIcon className="size-4" /> Copy
              </button>
            </div>
          </>
        ) : (
          <p className="mb-3 text-sm text-muted-foreground">
            {code.data?.exists
              ? `You have a code (made ${when(code.data.createdAt)}, last used ${when(code.data.lastUsedAt)}). It can't be shown again; make a new one if you've lost it.`
              : "Make a code, then paste it into the Apple Music Shortcut on your iPhone."}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => make.mutate()}
            disabled={make.isPending}
            aria-label={code.data?.exists ? "Make a new import code" : "Make an import code"}
            className="rounded-full border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
          >
            {code.data?.exists ? "Make a new code" : "Make a code"}
          </button>
          {code.data?.exists && (
            <button
              type="button"
              onClick={() => off.mutate()}
              disabled={off.isPending}
              aria-label="Turn off the import code"
              className="rounded-full border px-4 py-2 text-sm font-medium text-destructive hover:bg-accent disabled:opacity-50"
            >
              Turn off
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ListMusicIcon className="size-4" /> Uploaded lists
          </div>
          {running ? (
            <button
              type="button"
              onClick={() => {
                stop.current = true;
              }}
              aria-label="Pause the import"
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              <Loader2Icon className="size-4 animate-spin" /> Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={run}
              disabled={!pending.length}
              aria-label="Add the uploaded songs to TuneTrek"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-40"
            >
              <PlayIcon className="size-4" /> {items.some((j) => j.done > 0 && j.status !== "done") ? "Resume" : "Import"}
            </button>
          )}
        </div>
        {running && (
          <p className="mb-2 text-xs text-muted-foreground">Keep this page open while songs are matched.</p>
        )}
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing yet. Run the Shortcut on your iPhone; lists appear here within a few seconds.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((j) => (
              <JobRow key={j.id} job={j} busy={running} onRemove={() => remove.mutate(j.id)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function JobRow({ job, busy, onRemove }: { job: ImportJob; busy: boolean; onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  const missing = useQuery({ ...importUnmatchedQuery(job.id), enabled: open });
  const pct = job.total ? Math.round((job.done / job.total) * 100) : 100;
  return (
    <li className="rounded-2xl border p-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{job.name}</div>
          <div className="text-xs text-muted-foreground">
            {KIND[job.kind]} · {job.done}/{job.total} checked · {job.matched} added
            {job.unmatched ? ` · ${job.unmatched} not found` : ""}
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={`Remove the import ${job.name}`}
          className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent disabled:opacity-40"
        >
          <Trash2Icon className="size-4" />
        </button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-[width]", job.status === "done" ? "bg-emerald-500" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
      {job.unmatched > 0 && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} songs not found in ${job.name}`}
          className="mt-2 text-xs font-medium text-primary"
        >
          {open ? "Hide" : "Show"} songs not found
        </button>
      )}
      {open && (
        <ul className="mt-2 max-h-56 overflow-y-auto text-xs text-muted-foreground">
          {missing.isLoading && <li>Loading…</li>}
          {missing.data?.items.map((s, i) => (
            <li key={`${s.title}-${i}`} className="truncate py-0.5">
              {s.title}
              {s.artist ? ` — ${s.artist}` : ""}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
