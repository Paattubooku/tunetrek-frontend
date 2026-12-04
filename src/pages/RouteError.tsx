import { RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect } from "react";
import { Link, useRouteError } from "react-router";
import { Button } from "@/components/ui/button";
import { reportError } from "@/lib/report";
import { EmptyState } from "./_shared";

/** A new deploy renames the page chunks; an old tab then fails to load them. A reload fixes it. */
const isStaleChunk = (e: unknown) => e instanceof Error && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(e.message);

export default function RouteError() {
  const error = useRouteError();
  const stale = isStaleChunk(error);
  useEffect(() => {
    if (import.meta.env.DEV) console.error(error);
    if (!stale) reportError(error);
  }, [error, stale]);
  return (
    <EmptyState icon={<TriangleAlertIcon className="size-7" />} title={stale ? "TuneTrek was updated" : "Something went wrong"}>
      <p className="text-sm text-muted-foreground">
        {stale ? "Reload to get the latest version." : "This page hit a snag. Reloading usually fixes it; your music and library are safe."}
      </p>
      <div className="flex gap-2">
        <Button onClick={() => location.reload()} aria-label="Reload the page">
          <RotateCwIcon /> Reload
        </Button>
        {!stale && (
          <Button asChild variant="secondary">
            <Link to="/">Back home</Link>
          </Button>
        )}
      </div>
    </EmptyState>
  );
}
